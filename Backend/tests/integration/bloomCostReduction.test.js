import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createBloomRegistry } from '../../src/cache/bloomRegistry.js';
import { CacheManager } from '../../src/cache/cacheManager.js';
import { createAuthenticateAdmin } from '../../src/middlewares/authenticateAdmin.js';
import { createAuthRouter } from '../../src/modules/auth/auth.routes.js';
import { createAuthService, hashPassword, signAccessToken } from '../../src/modules/auth/auth.service.js';
import { createAdminCarsRouter } from '../../src/modules/cars/cars.admin.routes.js';
import { createAdminCarsService } from '../../src/modules/cars/cars.admin.service.js';
import { createPublicCarsRouter } from '../../src/modules/cars/cars.public.routes.js';
import { createPublicCarsService } from '../../src/modules/cars/cars.public.service.js';
import { createPublicInquiriesRouter } from '../../src/modules/inquiries/inquiries.public.routes.js';
import { createInquiriesService } from '../../src/modules/inquiries/inquiries.service.js';
import { createPublicShowroomQueriesRouter } from '../../src/modules/showroomQueries/showroomQueries.public.routes.js';
import { createShowroomQueriesService } from '../../src/modules/showroomQueries/showroomQueries.service.js';
import { WhatsAppAdapter } from '../../src/integrations/whatsapp/whatsappAdapter.js';

function createCountingRedis() {
  const store = new Map();
  const counts = { get: 0, set: 0, pipeline: 0 };
  return {
    counts,
    async get(key) {
      counts.get += 1;
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, val) {
      counts.set += 1;
      store.set(key, val);
      return 'OK';
    },
    async incr(key) {
      const next = Number(store.get(key) || 1) + 1;
      store.set(key, String(next));
      return next;
    },
    pipeline() {
      counts.pipeline += 1;
      const ops = [];
      const pipe = {
        set(k, v) {
          ops.push(['set', k, v]);
          return pipe;
        },
        incr(k) {
          ops.push(['incr', k]);
          return pipe;
        },
        del(...ks) {
          ops.push(['del', ks]);
          return pipe;
        },
        async exec() {
          for (const [op, k, v] of ops) {
            if (op === 'set' && !store.has(k)) store.set(k, v);
            if (op === 'incr') store.set(k, String(Number(store.get(k) || 1) + 1));
            if (op === 'del') {
              for (const key of k) store.delete(key);
            }
          }
          return [];
        },
      };
      return pipe;
    },
  };
}

async function createBloomHarness() {
  const redis = createCountingRedis();
  const cache = new CacheManager({ redis, readyCheck: () => true });
  const dbCounts = {
    carDetailReads: 0,
    carListReads: 0,
    adminEmailReads: 0,
  };

  const passwordHash = await hashPassword('SecretPass123!');
  const admins = [
    {
      id: 1,
      email: 'admin@autoza.local',
      full_name: 'Super Admin',
      password_hash: passwordHash,
      role: 'SUPER_ADMIN',
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      password_changed_at: '2026-01-01T00:00:00.000Z',
    },
  ];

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
      selling_price: '1250000.00',
      original_price: null,
      discount_amount: '0.00',
      discount_percent: '0.00',
      is_negotiable: true,
      publication_status: 'PUBLISHED',
      availability_status: 'AVAILABLE',
      is_featured: true,
      published_at: '2026-12-01T10:00:00.000Z',
      created_at: '2026-12-01T09:00:00.000Z',
      updated_at: '2026-12-01T10:00:00.000Z',
      deleted_at: null,
      primary_image: null,
      images: [{ id: 1, image_url: 'https://res.cloudinary.com/demo/car1.jpg', is_primary: true }],
    },
    {
      id: 202,
      slug: '2023-tata-nexon-draft-202',
      name: '2023 Tata Nexon XZ+',
      model: 'Nexon',
      variant: 'XZ+',
      brand_id: 3,
      brand_name: 'Tata',
      brand_slug: 'tata',
      category_id: 3,
      category_name: 'SUV',
      category_slug: 'suv',
      fuel_type_id: 1,
      fuel_type_code: 'PETROL',
      fuel_type_name: 'Petrol',
      transmission_type_id: 1,
      transmission_type_code: 'MANUAL',
      transmission_type_name: 'Manual',
      manufacturing_year: 2023,
      kilometers_driven: 8000,
      selling_price: '1100000.00',
      original_price: null,
      discount_amount: '0.00',
      discount_percent: '0.00',
      is_negotiable: true,
      publication_status: 'DRAFT',
      availability_status: 'AVAILABLE',
      is_featured: false,
      published_at: null,
      created_at: '2026-12-10T09:00:00.000Z',
      updated_at: '2026-12-10T09:00:00.000Z',
      deleted_at: null,
      primary_image: null,
      images: [{ id: 2, image_url: 'https://res.cloudinary.com/demo/car2.jpg', is_primary: true }],
    },
  ];

  const mockDb = {
    async transaction(fn) {
      return fn({ fn: { now: () => new Date().toISOString() } });
    },
  };

  const carsRepo = {
    async findPublishedCarIdentifiers() {
      return cars
        .filter((c) => c.publication_status === 'PUBLISHED' && !c.deleted_at)
        .map((c) => ({ id: c.id, slug: c.slug }));
    },
    async findByIdForUpdate(_trx, carId) {
      return cars.find((c) => c.id === Number(carId)) || null;
    },
    async updateCar(_trx, carId, patch) {
      const car = cars.find((c) => c.id === Number(carId));
      Object.assign(car, patch, { updated_at: new Date().toISOString() });
      return car;
    },
    async softDeleteCar(_trx, carId) {
      const car = cars.find((c) => c.id === Number(carId));
      Object.assign(car, { publication_status: 'ARCHIVED', is_featured: false, deleted_at: new Date().toISOString() });
      return 1;
    },
    async findPublicCars(_db, filters = {}) {
      dbCounts.carListReads += 1;
      const rows = cars.filter((c) => {
        if (c.publication_status !== 'PUBLISHED' || c.availability_status !== 'AVAILABLE' || c.deleted_at) {
          return false;
        }
        if (filters.brandSlug && c.brand_slug !== filters.brandSlug) return false;
        if (filters.categorySlug && c.category_slug !== filters.categorySlug) return false;
        return true;
      });
      return { rows, total: rows.length };
    },
    async findPublicCarByIdOrSlug(_db, idOrSlug) {
      dbCounts.carDetailReads += 1;
      return (
        cars.find(
          (c) =>
            c.publication_status === 'PUBLISHED' &&
            !c.deleted_at &&
            (c.id === Number(idOrSlug) || c.slug === String(idOrSlug))
        ) || null
      );
    },
    async findSimilarCars() {
      return [];
    },
  };

  const catalogRepo = {
    async findAllBrands() {
      return [
        { id: 2, slug: 'hyundai', name: 'Hyundai' },
        { id: 3, slug: 'tata', name: 'Tata' },
      ];
    },
    async findAllCategories() {
      return [{ id: 3, slug: 'suv', name: 'SUV' }];
    },
  };

  const authRepo = {
    async findActiveAdminEmails() {
      return admins.filter((a) => a.is_active).map((a) => ({ email: a.email }));
    },
    async findAdminByEmail(_db, email) {
      dbCounts.adminEmailReads += 1;
      return admins.find((a) => a.email === email) || null;
    },
    async markLoginSuccess() {},
    async insertRefreshToken() {
      return 1;
    },
  };

  const mediaRepo = {
    async hasPrimaryImage(_trx, carId) {
      const car = cars.find((c) => c.id === Number(carId));
      return Boolean(car?.images?.some((i) => i.is_primary));
    },
  };

  const auditSvc = { async record() {} };

  const bloom = createBloomRegistry({
    db: mockDb,
    carsRepo,
    catalogRepo,
    authRepo,
    logger: { warn: () => {}, info: () => {}, error: () => {} },
  });
  await bloom.syncAll(mockDb);

  const authMiddleware = createAuthenticateAdmin({
    findAdminById: async (id) => admins.find((a) => a.id === id) || null,
  });

  const publicCarsSvc = createPublicCarsService({ db: mockDb, carsRepo, cache, bloom });
  const adminCarsSvc = createAdminCarsService({ db: mockDb, carsRepo, mediaRepo, auditSvc, cache, bloom });
  const inquiriesSvc = createInquiriesService({
    db: mockDb,
    carsRepo,
    inquiriesRepo: { async createInquiry(_db, d) { return { id: 1, ...d }; } },
    whatsapp: new WhatsAppAdapter({ businessPhone: '919999999999' }),
    cache,
    bloom,
  });
  const queriesSvc = createShowroomQueriesService({
    db: mockDb,
    carsRepo,
    queriesRepo: { async createQuery(_db, d) { return { id: 1, ...d }; } },
    auditSvc,
    cache,
    bloom,
  });
  const authSvc = createAuthService({ db: mockDb, authRepo, auditSvc, bloom });

  const app = createApp({
    publicCarsRouter: createPublicCarsRouter({ carsSvc: publicCarsSvc }),
    adminCarsRouter: createAdminCarsRouter({ carsSvc: adminCarsSvc, authMiddleware }),
    publicInquiriesRouter: createPublicInquiriesRouter({ inquiriesSvc, limiter: (_req, _res, next) => next() }),
    publicShowroomQueriesRouter: createPublicShowroomQueriesRouter({ queriesSvc, limiter: (_req, _res, next) => next() }),
    authRouter: createAuthRouter({ authSvc, loginLimiter: (_req, _res, next) => next() }),
  });

  return { app, redis, dbCounts, bloom };
}

describe('Bloom Filter Request-Cost Reduction Integration', () => {
  it('blocks nonexistent car IDs, slugs, inquiries, and invalid filter queries with 0 Redis & 0 TiDB calls', async () => {
    const { app, redis, dbCounts, bloom } = await createBloomHarness();

    const r1 = await request(app).get('/api/v1/cars/nonexistent-fake-car-9999');
    const r2 = await request(app).get('/api/v1/cars/999999');
    const r3 = await request(app).get('/api/v1/cars/999999/similar');
    const r4 = await request(app).post('/api/v1/inquiries/whatsapp').send({ car_id: 999999 });
    const r5 = await request(app).post('/api/v1/showroom-queries').send({
      customer_name: 'Buyer One',
      customer_phone: '9876543210',
      car_id: 999999,
    });
    const r6 = await request(app).get('/api/v1/cars?brand=unknown-spaceship');
    const r7 = await request(app).get('/api/v1/cars/search?q=suv&category=nonexistent-body');

    expect(r1.status).toBe(404);
    expect(r2.status).toBe(404);
    expect(r3.status).toBe(404);
    expect(r4.status).toBe(404);
    expect(r5.status).toBe(404);

    expect(r6.status).toBe(200);
    expect(r6.headers['x-cache']).toBe('BLOOM_FILTER');
    expect(r6.body.data).toEqual([]);
    expect(r6.body.meta.total).toBe(0);

    expect(r7.status).toBe(200);
    expect(r7.headers['x-cache']).toBe('BLOOM_FILTER');
    expect(r7.body.data).toEqual([]);

    expect(dbCounts.carDetailReads).toBe(0);
    expect(dbCounts.carListReads).toBe(0);
    expect(redis.counts.get).toBe(0);
    expect(redis.counts.set).toBe(0);

    const metrics = bloom.getMetrics();
    expect(metrics.carRejects).toBe(5);
    expect(metrics.filterRejects).toBe(2);
  });

  it('registers newly published cars immediately and drops archived cars cleanly', async () => {
    const { app, dbCounts } = await createBloomHarness();
    const token = await signAccessToken({ adminId: 1, role: 'SUPER_ADMIN', email: 'admin@autoza.local' });

    // Before publish, DRAFT car #202 is rejected with 0 DB lookups
    const beforePub = await request(app).get('/api/v1/cars/202');
    expect(beforePub.status).toBe(404);
    expect(dbCounts.carDetailReads).toBe(0);

    // Publish car #202
    const pubRes = await request(app)
      .patch('/api/v1/admin/cars/202/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ publication_status: 'PUBLISHED' });
    expect(pubRes.status).toBe(200);

    // Now car #202 resolves cleanly
    const afterPub = await request(app).get('/api/v1/cars/202');
    expect(afterPub.status).toBe(200);
    expect(afterPub.body.data.id).toBe(202);
    expect(dbCounts.carDetailReads).toBe(1);

    // Archive car #202 -> bloom rebuild drops it -> future hits cost 0 DB reads
    const delRes = await request(app)
      .delete('/api/v1/admin/cars/202')
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    const readsBefore = dbCounts.carDetailReads;
    const afterArchive = await request(app).get('/api/v1/cars/202');
    expect(afterArchive.status).toBe(404);
    expect(dbCounts.carDetailReads).toBe(readsBefore);
  });

  it('skips TiDB email lookup for unknown login emails while allowing valid admin login', async () => {
    const { app, dbCounts, bloom } = await createBloomHarness();

    const badLogin = await request(app).post('/api/v1/admin/auth/login').send({
      email: 'attacker@invalid-domain.com',
      password: 'WrongPassword123!',
    });
    expect(badLogin.status).toBe(401);
    expect(dbCounts.adminEmailReads).toBe(0);
    expect(bloom.getMetrics().loginDbSkips).toBe(1);

    const okLogin = await request(app).post('/api/v1/admin/auth/login').send({
      email: 'admin@autoza.local',
      password: 'SecretPass123!',
    });
    expect(okLogin.status).toBe(200);
    expect(dbCounts.adminEmailReads).toBe(1);
    expect(okLogin.body.data.accessToken).toBeTruthy();
  }, 15000);
});
