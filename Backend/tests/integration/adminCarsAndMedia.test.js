import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { createAuthenticateAdmin } from '../../src/middlewares/authenticateAdmin.js';
import { signAccessToken } from '../../src/modules/auth/auth.service.js';
import { createAdminCarsRouter } from '../../src/modules/cars/cars.admin.routes.js';
import { createAdminCarsService } from '../../src/modules/cars/cars.admin.service.js';
import { createAdminMediaRouter } from '../../src/modules/media/media.routes.js';
import { createMediaService } from '../../src/modules/media/media.service.js';

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

function createInMemoryInventoryHarness() {
  const cars = [];
  const images = [];
  const audits = [];
  let nextCarId = 1;
  let nextImgId = 1;

  const trxObj = Object.assign(
    (tableName) => {
      if (tableName === 'car_images') {
        return {
          where(cond) {
            return {
              async update(patch) {
                for (const img of images) {
                  if (
                    (cond.car_id === undefined || img.car_id === cond.car_id) &&
                    (cond.is_primary === undefined || img.is_primary === cond.is_primary)
                  ) {
                    Object.assign(img, patch);
                  }
                }
              },
            };
          },
        };
      }
      return {};
    },
    { fn: { now: () => new Date() } }
  );

  const mockDb = {
    async transaction(fn) {
      return fn(trxObj);
    },
  };

  const hydrate = (car) => ({
    ...car,
    brand_name: 'Hyundai',
    brand_slug: 'hyundai',
    category_name: 'SUV',
    category_slug: 'suv',
    fuel_type_code: 'PETROL',
    fuel_type_name: 'Petrol',
    transmission_type_code: 'MANUAL',
    transmission_type_name: 'Manual',
    images: images
      .filter((i) => i.car_id === car.id)
      .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order),
  });

  const carsRepo = {
    async findByIdForUpdate(_trx, id) {
      return cars.find((c) => c.id === Number(id)) || null;
    },
    async findAdminCarById(_ex, id) {
      const car = cars.find((c) => c.id === Number(id));
      return car ? hydrate(car) : null;
    },
    async findAdminCars(_ex, filters) {
      const filtered = cars.filter((c) => (filters.includeDeleted ? true : !c.deleted_at));
      const rows = filtered.map((car) => {
        const primary = images.find((i) => i.car_id === car.id && i.is_primary) || null;
        const { images: _ignored, ...rest } = hydrate(car);
        return {
          ...rest,
          primary_image: primary
            ? { image_url: primary.image_url, width: primary.width, height: primary.height }
            : null,
        };
      });
      return { rows, total: rows.length };
    },
    async createCar(_trx, data) {
      const row = { id: nextCarId++, created_at: new Date(), updated_at: new Date(), deleted_at: null, ...data };
      cars.push(row);
      return hydrate(row);
    },
    async updateCar(_trx, id, data) {
      const car = cars.find((c) => c.id === Number(id));
      Object.assign(car, data, { updated_at: new Date() });
      return hydrate(car);
    },
    async softDeleteCar(_trx, id) {
      const car = cars.find((c) => c.id === Number(id));
      car.publication_status = 'ARCHIVED';
      car.is_featured = false;
      car.deleted_at = new Date();
    },
  };

  const mediaRepo = {
    async countImagesByCarId(_ex, carId) {
      return images.filter((i) => i.car_id === Number(carId)).length;
    },
    async hasPrimaryImage(_ex, carId) {
      return images.some((i) => i.car_id === Number(carId) && i.is_primary);
    },
    async findImageByIdForUpdate(_trx, imageId) {
      return images.find((i) => i.id === Number(imageId)) || null;
    },
    async insertCarImages(_trx, rows) {
      const inserted = rows.map((r) => ({ id: nextImgId++, created_at: new Date(), ...r }));
      images.push(...inserted);
      return inserted;
    },
    async setPrimaryImageAtomic(_trx, { carId, imageId }) {
      const target = images.find((i) => i.id === Number(imageId) && i.car_id === Number(carId));
      if (!target) return null;
      for (const img of images) {
        if (img.car_id === Number(carId)) img.is_primary = img.id === target.id;
      }
      return target;
    },
    async deleteImageAndPromoteNext(_trx, imageId) {
      const idx = images.findIndex((i) => i.id === Number(imageId));
      if (idx === -1) return null;
      const [deleted] = images.splice(idx, 1);
      if (deleted.is_primary) {
        const next = images
          .filter((i) => i.car_id === deleted.car_id)
          .sort((a, b) => a.display_order - b.display_order)[0];
        if (next) next.is_primary = true;
      }
      return deleted;
    },
  };

  const storage = {
    uploadImage: vi.fn(async ({ folder }) => {
      const n = Math.random().toString(36).slice(2, 8);
      return {
        provider: 'CLOUDINARY',
        publicId: `${folder}/img_${n}`,
        url: `https://res.cloudinary.com/demo-cloud/image/upload/${folder}/img_${n}.png`,
        width: 1200,
        height: 800,
        fileSizeBytes: VALID_PNG_BUFFER.length,
        mimeType: 'image/png',
      };
    }),
    deleteImage: vi.fn(async () => ({ result: 'ok' })),
  };

  const cache = {
    invalidateCarMutation: vi.fn(async () => {}),
  };

  const auditSvc = {
    record: vi.fn(async (_ex, entry) => {
      audits.push(entry);
    }),
  };

  const carsSvc = createAdminCarsService({
    db: mockDb,
    carsRepo,
    mediaRepo,
    auditSvc,
    cache,
    lookupVerifier: async () => ({ brand: { id: 2, name: 'Hyundai' } }),
  });

  const mediaSvc = createMediaService({
    db: mockDb,
    carsRepo,
    mediaRepo,
    storage,
    auditSvc,
    cache,
  });

  const authMiddleware = createAuthenticateAdmin({
    findAdminById: async (id) => ({
      id,
      email: 'admin@autoza.local',
      full_name: 'Super Admin',
      role: 'SUPER_ADMIN',
      is_active: true,
    }),
  });

  const app = createApp({
    adminCarsRouter: createAdminCarsRouter({ carsSvc, authMiddleware }),
    adminMediaRouter: createAdminMediaRouter({ mediaSvc, authMiddleware }),
  });

  return { app, cars, images, audits, storage, cache, mediaRepo };
}

describe('Admin Cars & Media HTTP Integration (Milestone 3)', () => {
  const samplePayload = {
    brand_id: 2,
    category_id: 3,
    fuel_type_id: 1,
    transmission_type_id: 1,
    name: '2022 Hyundai Creta SX',
    model: 'Creta',
    variant: 'SX 1.5 Petrol',
    manufacturing_year: 2022,
    registration_year: 2022,
    kilometers_driven: 21000,
    selling_price: 1295000,
    is_negotiable: true,
  };

  it('executes full draft -> image upload -> primary switch -> publish -> sold -> image delete -> archive lifecycle', async () => {
    const { app, images, audits, storage, cache } = createInMemoryInventoryHarness();
    const token = await signAccessToken({ adminId: 1, role: 'SUPER_ADMIN', email: 'admin@autoza.local' });

    // Unauthenticated blocked
    const unauth = await request(app).post('/api/v1/admin/cars').send(samplePayload);
    expect(unauth.status).toBe(401);

    // 1. Create Draft
    const createRes = await request(app)
      .post('/api/v1/admin/cars')
      .set('Authorization', `Bearer ${token}`)
      .send(samplePayload);
    expect(createRes.status).toBe(201);
    const carId = createRes.body.data.id;
    expect(createRes.body.data.publicationStatus).toBe('DRAFT');
    expect(cache.invalidateCarMutation).toHaveBeenCalledTimes(1);

    // 2. Publish blocked without primary image (409)
    const prematurePublish = await request(app)
      .patch(`/api/v1/admin/cars/${carId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ publication_status: 'PUBLISHED' });
    expect(prematurePublish.status).toBe(409);

    // 3. Reject spoofed SVG upload (415)
    const badUpload = await request(app)
      .post(`/api/v1/admin/cars/${carId}/images`)
      .set('Authorization', `Bearer ${token}`)
      .attach('images', Buffer.from('<svg></svg>'), 'fake.jpg');
    expect(badUpload.status).toBe(415);

    // 4. Upload 2 valid PNG images
    const uploadRes = await request(app)
      .post(`/api/v1/admin/cars/${carId}/images`)
      .set('Authorization', `Bearer ${token}`)
      .attach('images', VALID_PNG_BUFFER, 'front.png')
      .attach('images', VALID_PNG_BUFFER, 'rear.png');
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data).toHaveLength(2);
    expect(uploadRes.body.data[0].isPrimary).toBe(true);
    expect(uploadRes.body.data[1].isPrimary).toBe(false);

    const img1Id = uploadRes.body.data[0].id;
    const img2Id = uploadRes.body.data[1].id;

    // Verify GET /api/v1/admin/cars populates primaryImage from primary_image list projection
    const listAfterUpload = await request(app)
      .get('/api/v1/admin/cars')
      .set('Authorization', `Bearer ${token}`);
    expect(listAfterUpload.status).toBe(200);
    expect(listAfterUpload.body.data[0].primaryImage?.url).toBe(uploadRes.body.data[0].url);

    // 5. Switch primary image to img2
    const switchRes = await request(app)
      .patch(`/api/v1/admin/cars/${carId}/images/${img2Id}/primary`)
      .set('Authorization', `Bearer ${token}`);
    expect(switchRes.status).toBe(200);
    expect(switchRes.body.data.isPrimary).toBe(true);

    // 6. Publish + Feature
    const publishRes = await request(app)
      .patch(`/api/v1/admin/cars/${carId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ publication_status: 'PUBLISHED', is_featured: true });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.publicationStatus).toBe('PUBLISHED');
    expect(publishRes.body.data.isFeatured).toBe(true);
    expect(publishRes.body.data.publishedAt).toBeTruthy();

    // 7. Mark SOLD -> auto-unfeatures & stamps soldAt
    const soldRes = await request(app)
      .patch(`/api/v1/admin/cars/${carId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ availability_status: 'SOLD' });
    expect(soldRes.status).toBe(200);
    expect(soldRes.body.data.availabilityStatus).toBe('SOLD');
    expect(soldRes.body.data.isFeatured).toBe(false);
    expect(soldRes.body.data.soldAt).toBeTruthy();

    // 8. Delete current primary image (img2) -> auto-promotes img1 & destroys Cloudinary asset
    const delImgRes = await request(app)
      .delete(`/api/v1/admin/images/${img2Id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delImgRes.status).toBe(200);
    expect(storage.deleteImage).toHaveBeenCalledTimes(1);
    expect(images.find((i) => i.id === img1Id).is_primary).toBe(true);

    // 9. Archive (soft-delete) car -> repeat archive returns 404
    const archiveRes = await request(app)
      .delete(`/api/v1/admin/cars/${carId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(archiveRes.status).toBe(200);

    const repeatArchive = await request(app)
      .delete(`/api/v1/admin/cars/${carId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(repeatArchive.status).toBe(404);
    expect(audits.length).toBeGreaterThanOrEqual(6);
  });

  it('performs compensating Cloudinary deletion if DB transaction fails after upload', async () => {
    const harness = createInMemoryInventoryHarness();
    const token = await signAccessToken({ adminId: 1, role: 'SUPER_ADMIN', email: 'admin@autoza.local' });

    const createRes = await request(harness.app)
      .post('/api/v1/admin/cars')
      .set('Authorization', `Bearer ${token}`)
      .send(samplePayload);
    const carId = createRes.body.data.id;

    // Force DB insert failure after Cloudinary upload succeeds
    harness.mediaRepo.insertCarImages = vi.fn(async () => {
      throw new Error('TiDB transient failure');
    });

    const uploadRes = await request(harness.app)
      .post(`/api/v1/admin/cars/${carId}/images`)
      .set('Authorization', `Bearer ${token}`)
      .attach('images', VALID_PNG_BUFFER, 'front.png');

    expect(uploadRes.status).toBe(500);
    expect(harness.storage.uploadImage).toHaveBeenCalledTimes(1);
    expect(harness.storage.deleteImage).toHaveBeenCalledTimes(1);
  });

  it('blocks deleting the sole remaining image of a PUBLISHED car (409) until unpublished', async () => {
    const { app, images, storage } = createInMemoryInventoryHarness();
    const token = await signAccessToken({ adminId: 1, role: 'SUPER_ADMIN', email: 'admin@autoza.local' });

    const createRes = await request(app)
      .post('/api/v1/admin/cars')
      .set('Authorization', `Bearer ${token}`)
      .send(samplePayload);
    const carId = createRes.body.data.id;

    const uploadRes = await request(app)
      .post(`/api/v1/admin/cars/${carId}/images`)
      .set('Authorization', `Bearer ${token}`)
      .attach('images', VALID_PNG_BUFFER, 'sole.png');
    expect(uploadRes.status).toBe(201);
    const soleImgId = uploadRes.body.data[0].id;

    const publishRes = await request(app)
      .patch(`/api/v1/admin/cars/${carId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ publication_status: 'PUBLISHED' });
    expect(publishRes.status).toBe(200);

    // Deleting last image while PUBLISHED must fail with 409 and preserve asset
    const blockedDelete = await request(app)
      .delete(`/api/v1/admin/images/${soleImgId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(blockedDelete.status).toBe(409);
    expect(blockedDelete.body.error.code).toBe('CONFLICT');
    expect(images).toHaveLength(1);
    expect(storage.deleteImage).not.toHaveBeenCalled();

    // Moving back to DRAFT allows deleting the image cleanly
    const unpublishRes = await request(app)
      .patch(`/api/v1/admin/cars/${carId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ publication_status: 'DRAFT' });
    expect(unpublishRes.status).toBe(200);

    const allowedDelete = await request(app)
      .delete(`/api/v1/admin/images/${soleImgId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(allowedDelete.status).toBe(200);
    expect(images).toHaveLength(0);
    expect(storage.deleteImage).toHaveBeenCalledTimes(1);
  });
});
