import { bloomRegistry as defaultBloomRegistry } from '../../cache/bloomRegistry.js';
import { cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { ConflictError, NotFoundError, ValidationError } from '../../errors/AppError.js';
import { buildPaginationMeta, normalizePagination } from '../../utils/pagination.js';
import { buildCarSlug } from '../../utils/slugify.js';
import { AUDIT_ACTIONS, auditService as defaultAuditService } from '../audit/audit.service.js';
import { mediaRepository as defaultMediaRepository } from '../media/media.repository.js';
import { carsRepository as defaultCarsRepository } from './cars.repository.js';
import { toAdminCarDTO } from './cars.schema.js';

async function resolveLookups(trx, { brand_id, category_id, fuel_type_id, transmission_type_id }) {
  const [brand, category, fuel, transmission] = await Promise.all([
    trx('car_brands').where({ id: brand_id, is_active: true }).first('id', 'name'),
    trx('car_categories').where({ id: category_id, is_active: true }).first('id'),
    trx('fuel_types').where({ id: fuel_type_id }).first('id'),
    trx('transmission_types').where({ id: transmission_type_id }).first('id'),
  ]);

  if (!brand) throw new ValidationError('Invalid or inactive brand_id');
  if (!category) throw new ValidationError('Invalid or inactive category_id');
  if (!fuel) throw new ValidationError('Invalid fuel_type_id');
  if (!transmission) throw new ValidationError('Invalid transmission_type_id');

  return { brand };
}

function buildUpdatePayload(payload) {
  return {
    brand_id: payload.brand_id,
    category_id: payload.category_id,
    fuel_type_id: payload.fuel_type_id,
    transmission_type_id: payload.transmission_type_id,
    name: payload.name,
    model: payload.model,
    variant: payload.variant ?? null,
    manufacturing_year: payload.manufacturing_year,
    registration_year: payload.registration_year ?? null,
    mileage_kmpl: payload.mileage_kmpl ?? null,
    engine_cc: payload.engine_cc ?? null,
    kilometers_driven: payload.kilometers_driven,
    selling_price: payload.selling_price,
    is_negotiable: payload.is_negotiable,
    color: payload.color ?? null,
    ownership_count: payload.ownership_count,
    registration_state: payload.registration_state ?? null,
    registration_city: payload.registration_city ?? null,
    description: payload.description ?? null,
  };
}

export function createAdminCarsService({
  db = defaultDb,
  carsRepo = defaultCarsRepository,
  mediaRepo = defaultMediaRepository,
  auditSvc = defaultAuditService,
  cache = defaultCacheManager,
  bloom = defaultBloomRegistry,
  lookupVerifier = resolveLookups,
} = {}) {
  return {
    async createCar({ payload, adminId, ipAddress, requestId }) {
      const created = await db.transaction(async (trx) => {
        const { brand } = await lookupVerifier(trx, payload);
        const slug = buildCarSlug({
          manufacturingYear: payload.manufacturing_year,
          brandName: brand.name,
          name: payload.name,
          model: payload.model,
        });

        const car = await carsRepo.createCar(trx, {
          ...buildUpdatePayload(payload),
          created_by_admin_id: adminId,
          slug,
          publication_status: 'DRAFT',
          availability_status: 'AVAILABLE',
          is_featured: false,
        });

        await auditSvc.record(trx, {
          adminId,
          action: AUDIT_ACTIONS.CAR_CREATED,
          entityType: 'car',
          entityId: car.id,
          changes: { name: car.name, selling_price: car.selling_price, publication_status: 'DRAFT' },
          ipAddress,
          requestId,
        });

        return car;
      });

      await cache.invalidateCarMutation({ carId: created.id, slug: created.slug });
      return toAdminCarDTO(created);
    },

    async listAdminCars({ page = 1, limit = 20, publication_status, availability_status, include_deleted, q }) {
      const pagination = normalizePagination({ page, limit, maxLimit: 50 });
      const { rows, total } = await carsRepo.findAdminCars(
        db,
        {
          publicationStatus: publication_status,
          availabilityStatus: availability_status,
          includeDeleted: include_deleted,
          q,
        },
        pagination
      );

      return {
        items: rows.map(toAdminCarDTO),
        meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
      };
    },

    async getAdminCarById(carId) {
      const car = await carsRepo.findAdminCarById(db, carId);
      if (!car) {
        throw new NotFoundError('Car not found');
      }
      return toAdminCarDTO(car);
    },

    async updateCar({ carId, payload, adminId, ipAddress, requestId }) {
      const updated = await db.transaction(async (trx) => {
        const existing = await carsRepo.findByIdForUpdate(trx, carId);
        if (!existing || existing.deleted_at) {
          throw new NotFoundError('Car not found');
        }

        await lookupVerifier(trx, payload);
        const updateFields = buildUpdatePayload(payload);
        if (Number(payload.selling_price) !== Number(existing.selling_price)) {
          updateFields.original_price = null;
          updateFields.discount_amount = '0.00';
          updateFields.discount_percent = '0.00';
        }
        const saved = await carsRepo.updateCar(trx, carId, updateFields);

        await auditSvc.record(trx, {
          adminId,
          action: AUDIT_ACTIONS.CAR_UPDATED,
          entityType: 'car',
          entityId: carId,
          changes: {
            previous_price: existing.selling_price,
            new_price: saved.selling_price,
            name: saved.name,
          },
          ipAddress,
          requestId,
        });

        return saved;
      });

      await cache.invalidateCarMutation({ carId: updated.id, slug: updated.slug });
      return toAdminCarDTO(updated);
    },

    async updateCarStatus({ carId, payload, adminId, ipAddress, requestId }) {
      const updated = await db.transaction(async (trx) => {
        const existing = await carsRepo.findByIdForUpdate(trx, carId);
        if (!existing || existing.deleted_at) {
          throw new NotFoundError('Car not found');
        }

        const targetPub = payload.publication_status ?? existing.publication_status;
        const targetAvail = payload.availability_status ?? existing.availability_status;
        let targetFeatured = payload.is_featured !== undefined ? payload.is_featured : Boolean(existing.is_featured);

        if (targetPub === 'PUBLISHED' && existing.publication_status !== 'PUBLISHED') {
          const hasPrimary = await mediaRepo.hasPrimaryImage(trx, carId);
          if (!hasPrimary) {
            throw new ConflictError('Upload at least one image before publishing a car');
          }
        }

        // Automatically unfeature sold vehicles; explicitly disallow featuring draft/sold vehicles
        if (payload.availability_status === 'SOLD' && payload.is_featured === undefined) {
          targetFeatured = false;
        }
        if (targetFeatured && (targetPub !== 'PUBLISHED' || targetAvail !== 'AVAILABLE')) {
          throw new ConflictError('Only published and available cars can be featured');
        }

        const patch = {
          publication_status: targetPub,
          availability_status: targetAvail,
          is_featured: targetFeatured,
        };

        if (targetPub === 'PUBLISHED' && !existing.published_at) {
          patch.published_at = trx.fn.now(3);
        }
        if (targetAvail === 'SOLD' && existing.availability_status !== 'SOLD') {
          patch.sold_at = trx.fn.now(3);
        } else if (targetAvail === 'AVAILABLE' && existing.availability_status === 'SOLD') {
          patch.sold_at = null;
        }

        const saved = await carsRepo.updateCar(trx, carId, patch);

        await auditSvc.record(trx, {
          adminId,
          action: AUDIT_ACTIONS.CAR_STATUS_CHANGED,
          entityType: 'car',
          entityId: carId,
          changes: {
            before: {
              publication_status: existing.publication_status,
              availability_status: existing.availability_status,
              is_featured: Boolean(existing.is_featured),
            },
            after: {
              publication_status: saved.publication_status,
              availability_status: saved.availability_status,
              is_featured: Boolean(saved.is_featured),
            },
          },
          ipAddress,
          requestId,
        });

        return saved;
      });

      await cache.invalidateCarMutation({ carId: updated.id, slug: updated.slug });
      if (bloom.filters?.publishedCars?.ready) {
        if (updated.publication_status === 'PUBLISHED') {
          bloom.registerCar({ id: updated.id, slug: updated.slug });
        } else {
          await bloom.rebuildPublishedCars(db);
        }
      }
      return toAdminCarDTO(updated);
    },

    async archiveCar({ carId, adminId, ipAddress, requestId }) {
      const archived = await db.transaction(async (trx) => {
        const existing = await carsRepo.findByIdForUpdate(trx, carId);
        if (!existing || existing.deleted_at) {
          throw new NotFoundError('Car not found');
        }

        await carsRepo.softDeleteCar(trx, carId);

        await auditSvc.record(trx, {
          adminId,
          action: AUDIT_ACTIONS.CAR_ARCHIVED,
          entityType: 'car',
          entityId: carId,
          changes: {
            previous_publication_status: existing.publication_status,
            previous_availability_status: existing.availability_status,
          },
          ipAddress,
          requestId,
        });

        return existing;
      });

      await cache.invalidateCarMutation({ carId: archived.id, slug: archived.slug });
      if (bloom.filters?.publishedCars?.ready) {
        await bloom.rebuildPublishedCars(db);
      }
      return { id: archived.id, archived: true };
    },

    async applyCarDiscount({ carId, payload, adminId, ipAddress, requestId }) {
      const updated = await db.transaction(async (trx) => {
        const existing = await carsRepo.findByIdForUpdate(trx, carId);
        if (!existing || existing.deleted_at) {
          throw new NotFoundError('Car not found');
        }

        const hasActiveDiscount =
          Number(existing.discount_amount || 0) > 0 &&
          existing.original_price !== null &&
          existing.original_price !== undefined;
        const basePrice = hasActiveDiscount
          ? Number(existing.original_price)
          : Number(existing.selling_price);

        const rawValue = Number(payload.discount_value || 0);
        const discountType = payload.discount_type || 'AMOUNT';
        let patch;

        if (rawValue === 0) {
          patch = {
            selling_price: basePrice.toFixed(2),
            original_price: null,
            discount_amount: '0.00',
            discount_percent: '0.00',
          };
        } else {
          const rawDiscountAmount =
            discountType === 'PERCENT' ? basePrice * (rawValue / 100) : rawValue;
          const discountAmount = Math.round(rawDiscountAmount * 100) / 100;

          if (!Number.isFinite(discountAmount) || discountAmount <= 0 || discountAmount >= basePrice) {
            throw new ValidationError(
              'Discount must be positive and strictly less than the vehicle price'
            );
          }

          const finalPrice = Math.round((basePrice - discountAmount) * 100) / 100;
          if (!Number.isFinite(finalPrice) || finalPrice < 1) {
            throw new ValidationError(
              'Discount must leave a final selling price of at least ₹1'
            );
          }
          const discountPercent =
            discountType === 'PERCENT'
              ? Math.round(rawValue * 100) / 100
              : Math.round((discountAmount / basePrice) * 10000) / 100;

          patch = {
            original_price: basePrice.toFixed(2),
            selling_price: finalPrice.toFixed(2),
            discount_amount: discountAmount.toFixed(2),
            discount_percent: discountPercent.toFixed(2),
          };
        }

        const saved = await carsRepo.updateCar(trx, carId, patch);

        await auditSvc.record(trx, {
          adminId,
          action: AUDIT_ACTIONS.CAR_DISCOUNT_UPDATED,
          entityType: 'car',
          entityId: carId,
          changes: {
            name: saved.name,
            discount_type: discountType,
            discount_amount: saved.discount_amount,
            discount_percent: saved.discount_percent,
            original_price: saved.original_price,
            selling_price: saved.selling_price,
          },
          ipAddress,
          requestId,
        });

        return saved;
      });

      await cache.invalidateCarMutation({ carId: updated.id, slug: updated.slug });
      return toAdminCarDTO(updated);
    },

    async clearCarDiscount({ carId, adminId, ipAddress, requestId }) {
      return this.applyCarDiscount({
        carId,
        payload: { discount_type: 'AMOUNT', discount_value: 0 },
        adminId,
        ipAddress,
        requestId,
      });
    },
  };
}

export const adminCarsService = createAdminCarsService();
