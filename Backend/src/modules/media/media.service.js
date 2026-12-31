import { cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { logger as defaultLogger } from '../../config/logger.js';
import { ConflictError, NotFoundError, ValidationError } from '../../errors/AppError.js';
import { cloudinaryStorage as defaultStorage } from '../../integrations/storage/cloudinaryStorage.js';
import { MAX_IMAGES_PER_CAR } from '../../integrations/storage/storageAdapter.js';
import { AUDIT_ACTIONS, auditService as defaultAuditService } from '../audit/audit.service.js';
import { carsRepository as defaultCarsRepository } from '../cars/cars.repository.js';
import { mediaRepository as defaultMediaRepository } from './media.repository.js';
import { toCarImageDTO } from './media.schema.js';

export function createMediaService({
  db = defaultDb,
  carsRepo = defaultCarsRepository,
  mediaRepo = defaultMediaRepository,
  storage = defaultStorage,
  auditSvc = defaultAuditService,
  cache = defaultCacheManager,
  logger = defaultLogger,
} = {}) {
  return {
    async uploadCarImages({ carId, files, setPrimaryIndex, adminId, ipAddress, requestId }) {
      const [car, existingCount] = await Promise.all([
        carsRepo.findAdminCarById(db, carId, { skipImages: true }),
        mediaRepo.countImagesByCarId(db, carId),
      ]);
      if (!car || car.deleted_at) {
        throw new NotFoundError('Car not found');
      }

      if (setPrimaryIndex !== undefined && setPrimaryIndex >= files.length) {
        throw new ValidationError('set_primary_index exceeds uploaded image count');
      }

      if (existingCount + files.length > MAX_IMAGES_PER_CAR) {
        throw new ValidationError(
          `A car can have at most ${MAX_IMAGES_PER_CAR} images (currently ${existingCount})`
        );
      }

      const UPLOAD_CONCURRENCY = 3;
      const uploadedSlots = new Array(files.length);
      let nextIdx = 0;

      const workers = Array.from({ length: Math.min(UPLOAD_CONCURRENCY, files.length) }, async () => {
        while (true) {
          const idx = nextIdx++;
          if (idx >= files.length) break;
          const uploaded = await storage.uploadImage({
            buffer: files[idx].buffer,
            folder: `autoza/cars/${carId}`,
          });
          uploadedSlots[idx] = uploaded;
        }
      });

      const workerResults = await Promise.allSettled(workers);
      const uploadedAssets = uploadedSlots.filter(Boolean);
      const failedWorker = workerResults.find((r) => r.status === 'rejected');
      if (failedWorker) {
        // Compensating delete for all assets uploaded across concurrent workers
        await Promise.allSettled(uploadedAssets.map((asset) => storage.deleteImage(asset.publicId)));
        throw failedWorker.reason;
      }

      let insertedRows;
      try {
        insertedRows = await db.transaction(async (trx) => {
          const lockedCar = await carsRepo.findByIdForUpdate(trx, carId);
          if (!lockedCar || lockedCar.deleted_at) {
            throw new NotFoundError('Car not found');
          }

          const hasPrimary = await mediaRepo.hasPrimaryImage(trx, carId);
          if (setPrimaryIndex !== undefined && hasPrimary) {
            await trx('car_images').where({ car_id: carId, is_primary: true }).update({ is_primary: false });
          }

          const rowsToInsert = uploadedAssets.map((asset, idx) => {
            const shouldBePrimary =
              setPrimaryIndex !== undefined ? idx === setPrimaryIndex : !hasPrimary && idx === 0;

            return {
              car_id: carId,
              storage_provider: asset.provider,
              storage_public_id: asset.publicId,
              image_url: asset.url,
              width: asset.width,
              height: asset.height,
              file_size_bytes: asset.fileSizeBytes,
              mime_type: asset.mimeType,
              is_primary: shouldBePrimary,
              display_order: existingCount + idx,
            };
          });

          const saved = await mediaRepo.insertCarImages(trx, rowsToInsert);

          await auditSvc.record(trx, {
            adminId,
            action: AUDIT_ACTIONS.CAR_IMAGES_ADDED,
            entityType: 'car',
            entityId: carId,
            changes: { count: saved.length, public_ids: uploadedAssets.map((a) => a.publicId) },
            ipAddress,
            requestId,
          });

          return saved;
        });
      } catch (dbErr) {
        // Compensating cleanup in Cloudinary if DB transaction fails
        await Promise.allSettled(uploadedAssets.map((asset) => storage.deleteImage(asset.publicId)));
        throw dbErr;
      }

      await cache.invalidateCarMutation({ carId, slug: car.slug });
      return insertedRows.map(toCarImageDTO);
    },

    async setPrimaryImage({ carId, imageId, adminId, ipAddress, requestId }) {
      const { updatedImage, carSlug } = await db.transaction(async (trx) => {
        const car = await carsRepo.findByIdForUpdate(trx, carId);
        if (!car || car.deleted_at) {
          throw new NotFoundError('Car not found');
        }

        const updated = await mediaRepo.setPrimaryImageAtomic(trx, { carId, imageId });
        if (!updated) {
          throw new NotFoundError('Image not found for this car');
        }

        await auditSvc.record(trx, {
          adminId,
          action: AUDIT_ACTIONS.CAR_IMAGE_PRIMARY_SET,
          entityType: 'car_image',
          entityId: imageId,
          changes: { car_id: carId },
          ipAddress,
          requestId,
        });

        return { updatedImage: updated, carSlug: car.slug };
      });

      await cache.invalidateCarMutation({ carId, slug: carSlug });
      return toCarImageDTO(updatedImage);
    },

    async deleteImage({ imageId, adminId, ipAddress, requestId }) {
      const { deleted, carSlug } = await db.transaction(async (trx) => {
        let car = null;

        if (mediaRepo.findImageByIdForUpdate) {
          const target = await mediaRepo.findImageByIdForUpdate(trx, imageId);
          if (!target) {
            throw new NotFoundError('Image not found');
          }

          car = await carsRepo.findByIdForUpdate(trx, target.car_id);
          if (car && !car.deleted_at && car.publication_status === 'PUBLISHED') {
            const totalImages = await mediaRepo.countImagesByCarId(trx, target.car_id);
            if (totalImages <= 1) {
              throw new ConflictError(
                'Cannot delete the last image of a published car; unpublish or upload another image first'
              );
            }
          }
        }

        const existing = await mediaRepo.deleteImageAndPromoteNext(trx, imageId);
        if (!existing) {
          throw new NotFoundError('Image not found');
        }

        if (!car) {
          car = await carsRepo.findByIdForUpdate(trx, existing.car_id);
          if (car && !car.deleted_at && car.publication_status === 'PUBLISHED') {
            const remainingImages = await mediaRepo.countImagesByCarId(trx, existing.car_id);
            if (remainingImages === 0) {
              throw new ConflictError(
                'Cannot delete the last image of a published car; unpublish or upload another image first'
              );
            }
          }
        }

        await auditSvc.record(trx, {
          adminId,
          action: AUDIT_ACTIONS.CAR_IMAGE_DELETED,
          entityType: 'car_image',
          entityId: imageId,
          changes: {
            car_id: existing.car_id,
            storage_public_id: existing.storage_public_id,
            was_primary: Boolean(existing.is_primary),
          },
          ipAddress,
          requestId,
        });

        return { deleted: existing, carSlug: car?.slug ?? null };
      });

      try {
        await storage.deleteImage(deleted.storage_public_id);
      } catch (err) {
        logger.warn(
          { err: err.message, publicId: deleted.storage_public_id },
          'Cloudinary asset delete failed post-commit; orphan cleanup job will reconcile'
        );
      }

      await cache.invalidateCarMutation({ carId: deleted.car_id, slug: carSlug });
      return { id: deleted.id, deleted: true };
    },
  };
}

export const mediaService = createMediaService();
