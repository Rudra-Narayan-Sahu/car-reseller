import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { CacheManager } from '../../src/cache/cacheManager.js';
import { createAuthenticateAdmin } from '../../src/middlewares/authenticateAdmin.js';
import { signAccessToken } from '../../src/modules/auth/auth.service.js';
import { createAdminCarsRouter } from '../../src/modules/cars/cars.admin.routes.js';
import { createAdminCarsService } from '../../src/modules/cars/cars.admin.service.js';
import { createPublicCarsRouter } from '../../src/modules/cars/cars.public.routes.js';
import { createPublicCarsService } from '../../src/modules/cars/cars.public.service.js';

function createFakeRedis() {
  const store = new Map();
  return {
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, val) {
      store.set(key, val);
      return 'OK';
    },
    pipeline() {
      const ops = [];
      const pipe = {
        incr(key) {
          ops.push(['incr', key]);
          return pipe;
        },
        del(...keys) {
          ops.push(['del', keys]);
          return pipe;
        },
        async exec() {
          for (const [op, arg] of ops) {
            if (op === 'incr') {
              store.set(arg, String(Number(store.get(arg) || 1) + 1));
            } else if (op === 'del') {
              for (const k of arg) store.delete(k);
            }
          }
          return [];
        },
      };
      return pipe;
    },
  };
}

function createDiscountHarness() {
  const redis = createFakeRedis();
  const cache = new CacheManager({ redis, readyCheck: () => true });

  const cars = [
    {
      id: 101,
      slug: '2022-hyundai-creta-sx-101',
      name: '2022 Hyundai Creta SX',
      model: 'Creta',
      variant: 'SX Petrol',
      brand_id: 2,
      brand_name: 'Hyundai',
      brand_slug: 'hyundai',
      category_id: 3,
      category_name: 'SUV',
      category_slug: 'suv',
      fuel_type_id: 1,
      fuel_type_code: 'PETROL',
      fuel_type_name: 'Petrol',
      transmission_type_id: 1,
      transmission_type_code: 'MANUAL',
      transmission_type_name: 'Manual',
      manufacturing_year: 2022,
      kilometers_driven: 22000,
      selling_price: '1000000.00',
      original_price: null,
      discount_amount: '0.00',
      discount_percent: '0.00',
      is_negotiable: true,
      publication_status: 'PUBLISHED',
      availability_status: 'AVAILABLE',
      is_featured: true,
      deleted_at: null,
      primary_image: null,
      images: [],
    },
  ];
  const audits = [];

  const mockDb = {
    async transaction(fn) {
      return fn({ fn: { now: () => new Date() } });
    },
  };

  const carsRepo = {
    async findByIdForUpdate(_trx, id) {
      return cars.find((c) => c.id === Number(id)) || null;
    },
    async updateCar(_trx, id, patch) {
      const car = cars.find((c) => c.id === Number(id));
      Object.assign(car, patch);
      return car;
    },
    async findPublicCars(_db, filters = {}) {
      const rows = cars.filter((c) => {
        if (c.publication_status !== 'PUBLISHED' || c.availability_status !== 'AVAILABLE' || c.deleted_at) {
          return false;
        }
        if (filters.discounted === true && !(Number(c.discount_amount || 0) > 0)) {
          return false;
        }
        return true;
      });
      return { rows, total: rows.length };
    },
    async findPublicCarByIdOrSlug(_db, idOrSlug) {
      return cars.find((c) => c.id === Number(idOrSlug) || c.slug === String(idOrSlug)) || null;
    },
  };

  const auditSvc = {
    async record(_trx, entry) {
      audits.push(entry);
    },
  };

  const authMiddleware = createAuthenticateAdmin({
    findAdminById: async (id) => ({
      id,
      email: 'admin@autoza.local',
      full_name: 'Super Admin',
      role: 'SUPER_ADMIN',
      password_changed_at: '2026-01-01T00:00:00.000Z',
      is_active: true,
    }),
  });

  const adminCarsSvc = createAdminCarsService({
    db: mockDb,
    carsRepo,
    auditSvc,
    cache,
  });
  const publicCarsSvc = createPublicCarsService({
    db: mockDb,
    carsRepo,
    cache,
  });

  const app = createApp({
    adminCarsRouter: createAdminCarsRouter({ carsSvc: adminCarsSvc, authMiddleware }),
    publicCarsRouter: createPublicCarsRouter({ carsSvc: publicCarsSvc }),
  });

  return { app, audits };
}

describe('Admin Car Discounts API & Public Visibility', () => {
  it('applies flat & percentage discounts from original price, invalidates cache, and removes cleanly', async () => {
    const { app, audits } = createDiscountHarness();
    const token = await signAccessToken({ adminId: 1, role: 'SUPER_ADMIN', email: 'admin@autoza.local' });

    // Unauthenticated request rejected
    const unauth = await request(app)
      .patch('/api/v1/admin/cars/101/discount')
      .send({ discount_type: 'AMOUNT', discount_value: 50000 });
    expect(unauth.status).toBe(401);

    // Public discounted filter initially empty & cached
    const pubBefore = await request(app).get('/api/v1/cars?discounted=true');
    expect(pubBefore.status).toBe(200);
    expect(pubBefore.body.data).toHaveLength(0);

    // Invalid discount >= car price or leaving price below ₹1 rejected
    const tooHigh = await request(app)
      .patch('/api/v1/admin/cars/101/discount')
      .set('Authorization', `Bearer ${token}`)
      .send({ discount_type: 'AMOUNT', discount_value: 1000000 });
    expect(tooHigh.status).toBe(400);

    const subOneRupee = await request(app)
      .patch('/api/v1/admin/cars/101/discount')
      .set('Authorization', `Bearer ${token}`)
      .send({ discount_type: 'AMOUNT', discount_value: 999999.5 });
    expect(subOneRupee.status).toBe(400);

    // Apply flat ₹50,000 discount on ₹10,00,000 car
    const flatRes = await request(app)
      .patch('/api/v1/admin/cars/101/discount')
      .set('Authorization', `Bearer ${token}`)
      .send({ discount_type: 'AMOUNT', discount_value: 50000 });
    expect(flatRes.status).toBe(200);
    expect(flatRes.body.data.originalPrice).toBe('1000000.00');
    expect(flatRes.body.data.sellingPrice).toBe('950000.00');
    expect(flatRes.body.data.discountAmount).toBe(50000);
    expect(flatRes.body.data.discountPercent).toBe(5);

    // Cache invalidated -> public discounted list shows discounted car
    const pubAfter = await request(app).get('/api/v1/cars?discounted=true');
    expect(pubAfter.status).toBe(200);
    expect(pubAfter.headers['x-cache']).toBe('MISS');
    expect(pubAfter.body.data).toHaveLength(1);
    expect(pubAfter.body.data[0].originalPrice).toBe('1000000.00');
    expect(pubAfter.body.data[0].sellingPrice).toBe('950000.00');

    // Update to 10% discount -> calculated on original ₹10,00,000 (not ₹9,50,000)
    const pctRes = await request(app)
      .patch('/api/v1/admin/cars/101/discount')
      .set('Authorization', `Bearer ${token}`)
      .send({ discount_type: 'PERCENT', discount_value: 10 });
    expect(pctRes.status).toBe(200);
    expect(pctRes.body.data.originalPrice).toBe('1000000.00');
    expect(pctRes.body.data.sellingPrice).toBe('900000.00');
    expect(pctRes.body.data.discountAmount).toBe(100000);
    expect(pctRes.body.data.discountPercent).toBe(10);

    // Remove discount -> restores original price
    const delRes = await request(app)
      .delete('/api/v1/admin/cars/101/discount')
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.originalPrice).toBeNull();
    expect(delRes.body.data.sellingPrice).toBe('1000000.00');
    expect(delRes.body.data.discountAmount).toBe(0);
    expect(delRes.body.data.discountPercent).toBe(0);

    expect(audits).toHaveLength(3);
    expect(audits[0].action).toBe('CAR_DISCOUNT_UPDATED');
  });
});
