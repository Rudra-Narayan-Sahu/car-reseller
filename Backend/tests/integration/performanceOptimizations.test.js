import http from 'node:http';
import zlib from 'node:zlib';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.js';
import { CACHE_NAMESPACES } from '../../src/cache/cacheKeys.js';
import { CacheManager } from '../../src/cache/cacheManager.js';
import { shouldCompressResponse } from '../../src/middlewares/httpCompression.js';
import { createAuthenticateAdmin } from '../../src/middlewares/authenticateAdmin.js';
import { createAuditService } from '../../src/modules/audit/audit.service.js';
import { signAccessToken } from '../../src/modules/auth/auth.service.js';
import { createPublicCarsController } from '../../src/modules/cars/cars.public.controller.js';
import { createPublicCarsRouter } from '../../src/modules/cars/cars.public.routes.js';
import { createPublicCarsService } from '../../src/modules/cars/cars.public.service.js';
import { createAdminDashboardRouter } from '../../src/modules/dashboard/dashboard.routes.js';
import { createDashboardService } from '../../src/modules/dashboard/dashboard.service.js';
import { createHomeRouter } from '../../src/modules/home/home.routes.js';
import { createHomeService } from '../../src/modules/home/home.service.js';
import { createMediaService } from '../../src/modules/media/media.service.js';

function createTrackedFakeRedis() {
  const store = new Map();
  let gets = 0;
  let sets = 0;
  return {
    store,
    getStats: () => ({ gets, sets }),
    resetStats: () => {
      gets = 0;
      sets = 0;
    },
    async get(k) {
      gets += 1;
      return store.has(k) ? store.get(k) : null;
    },
    async set(k, v) {
      sets += 1;
      store.set(k, String(v));
      return 'OK';
    },
    async incr(k) {
      const next = Number(store.get(k) || 1) + 1;
      store.set(k, String(next));
      return next;
    },
    pipeline() {
      const ops = [];
      const pipe = {
        set(k, v, mode) {
          ops.push(['set', k, v, mode]);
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
          for (const [op, arg, val, mode] of ops) {
            if (op === 'set' && (mode !== 'NX' || !store.has(arg))) store.set(arg, String(val));
            if (op === 'incr') store.set(arg, String(Number(store.get(arg) || 1) + 1));
            if (op === 'del') for (const k of arg) store.delete(k);
          }
          return [];
        },
      };
      return pipe;
    },
  };
}

function buildPerfHarness() {
  const redis = createTrackedFakeRedis();
  const cache = new CacheManager({ redis, readyCheck: () => true });

  const brands = [{ id: 1, name: 'Hyundai', slug: 'hyundai', is_active: true }];
  const categories = [{ id: 1, name: 'SUV', slug: 'suv', is_active: true }];
  const fuelTypes = [{ id: 1, code: 'PETROL', name: 'Petrol' }];
  const transmissionTypes = [{ id: 1, code: 'AUTOMATIC', name: 'Automatic' }];

  // 8 long cars ensure > 1024 bytes JSON so Brotli/gzip threshold triggers realistically
  const cars = Array.from({ length: 8 }, (_, idx) => ({
    id: idx + 1,
    slug: `2023-hyundai-creta-sx-edition-${idx + 1}`,
    name: `2023 Hyundai Creta SX(O) Certified Edition ${idx + 1} with Full Showroom History`,
    model: 'Creta',
    variant: 'SX(O) Panoramic Sunroof',
    brand_id: 1,
    brand_name: 'Hyundai',
    brand_slug: 'hyundai',
    category_id: 1,
    category_name: 'SUV',
    category_slug: 'suv',
    fuel_type_id: 1,
    fuel_type_code: 'PETROL',
    fuel_type_name: 'Petrol',
    transmission_type_id: 1,
    transmission_type_code: 'AUTOMATIC',
    transmission_type_name: 'Automatic',
    manufacturing_year: 2023,
    kilometers_driven: 15000 + idx * 1000,
    selling_price: String(1400000 + idx * 25000),
    original_price: idx % 2 === 0 ? String(1500000 + idx * 25000) : null,
    discount_amount: idx % 2 === 0 ? '100000.00' : '0.00',
    discount_percent: idx % 2 === 0 ? '6.67' : '0.00',
    publication_status: 'PUBLISHED',
    availability_status: 'AVAILABLE',
    is_featured: idx < 4,
    description: '200-point inspected certified single owner Odisha vehicle cleanly serviced at authorized center.',
    primary_image_url: `https://res.cloudinary.com/demo/image/upload/v1/car-${idx + 1}.webp`,
    published_at: '2026-12-10T10:00:00.000Z',
    sold_at: null,
    deleted_at: null,
  }));

  const carsRepo = {
    async findPublicCars(_db, filters = {}, { limit = 12, offset = 0 } = {}) {
      let rows = cars.filter((c) => c.availability_status === 'AVAILABLE' && !c.deleted_at);
      if (filters.discounted) rows = rows.filter((c) => Number(c.discount_amount) > 0);
      return { rows: rows.slice(offset, offset + limit), total: rows.length };
    },
    async findFeaturedCars(_db, limit = 8) {
      return cars.filter((c) => c.is_featured && c.availability_status === 'AVAILABLE').slice(0, limit);
    },
  };

  const catalogRepo = {
    async findAllCategories() {
      return categories;
    },
    async findAllBrands(_db, { withCounts = false } = {}) {
      return brands.map((b) => ({
        ...b,
        available_count: withCounts ? cars.filter((c) => c.availability_status === 'AVAILABLE').length : undefined,
      }));
    },
    async findAllFuelTypes() {
      return fuelTypes;
    },
    async findAllTransmissionTypes() {
      return transmissionTypes;
    },
  };

  const dashboardRepo = {
    async getInventoryCounts() {
      return [{ publication_status: 'PUBLISHED', availability_status: 'AVAILABLE', is_featured: true, count: 4 }];
    },
    async getRecentCars() {
      return [];
    },
    async getInquiryMetrics() {
      return { totalInquiries: 2, inquiriesLast7Days: 2 };
    },
    async getShowroomQueryMetrics() {
      return { totalQueries: 1, newQueries: 1, queriesLast7Days: 1 };
    },
  };

  const bloom = {
    mightContainBrand: () => true,
    mightContainCategory: () => true,
    mightContainCar: () => true,
    ensureCarsNamespaceFresh: () => {},
  };

  const authMiddleware = createAuthenticateAdmin({
    findAdminById: async () => ({
      id: 1,
      email: 'admin@autoza.local',
      full_name: 'Admin',
      role: 'SUPER_ADMIN',
      is_active: true,
      password_changed_at: null,
    }),
  });

  const publicCarsSvc = createPublicCarsService({ carsRepo, cache, bloom });
  const homeSvc = createHomeService({ catalogRepo, carsRepo, cache });
  const dashboardSvc = createDashboardService({ dashboardRepo, cache });

  const app = createApp({
    publicCarsRouter: createPublicCarsRouter({ carsSvc: publicCarsSvc }),
    homeRouter: createHomeRouter({ homeSvc }),
    adminDashboardRouter: createAdminDashboardRouter({ dashboardSvc, authMiddleware }),
  });

  return { app, redis, cache, cars };
}

describe('Backend Performance Optimizations (Brotli, ETag 304, L1/SWR, Parallelism, /home)', () => {
  it('compresses JSON payloads with Brotli / gzip above threshold and skips binary media MIME types', async () => {
    const { app } = buildPerfHarness();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    const fetchRaw = (encoding) =>
      new Promise((resolve, reject) => {
        const req = http.request(
          `http://127.0.0.1:${port}/api/v1/cars`,
          { method: 'GET', headers: encoding ? { 'Accept-Encoding': encoding } : {} },
          (res) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
          }
        );
        req.on('error', reject);
        req.end();
      });

    try {
      const [brRes, gzRes, plainRes] = await Promise.all([
        fetchRaw('br'),
        fetchRaw('gzip'),
        fetchRaw('identity'),
      ]);

      expect(brRes.status).toBe(200);
      expect(brRes.headers['content-encoding']).toBe('br');
      expect(brRes.headers.vary).toContain('Accept-Encoding');
      const brDecoded = JSON.parse(zlib.brotliDecompressSync(brRes.body).toString('utf8'));
      expect(brDecoded.success).toBe(true);
      expect(brDecoded.data).toHaveLength(8);
      expect(brRes.body.length).toBeLessThan(plainRes.body.length);

      expect(gzRes.status).toBe(200);
      expect(gzRes.headers['content-encoding']).toBe('gzip');
      const gzDecoded = JSON.parse(zlib.gunzipSync(gzRes.body).toString('utf8'));
      expect(gzDecoded.data).toHaveLength(8);
      expect(gzRes.body.length).toBeLessThan(plainRes.body.length);

      const binarySkip = shouldCompressResponse(
        { headers: {} },
        { getHeader: () => 'image/webp' }
      );
      expect(binarySkip).toBe(false);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('generates stable ETags independent of X-Request-Id, serves 304 Not Modified, and updates cleanly after mutation', async () => {
    const { app, cache, cars } = buildPerfHarness();

    const res1 = await request(app).get('/api/v1/cars').set('X-Request-Id', 'req_one_1');
    const res2 = await request(app).get('/api/v1/cars').set('X-Request-Id', 'req_two_2');

    expect(res1.status).toBe(200);
    expect(res1.headers.etag).toBeTruthy();
    expect(res1.headers.etag).toBe(res2.headers.etag);
    expect(res1.headers['cache-control']).toContain('stale-while-revalidate=');

    const notModified = await request(app)
      .get('/api/v1/cars')
      .set('If-None-Match', res1.headers.etag);
    expect(notModified.status).toBe(304);
    expect(notModified.text || '').toBe('');
    expect(notModified.headers.etag).toBe(res1.headers.etag);

    // Mutate car + invalidate -> new ETag, If-None-Match with stale ETag returns fresh 200
    cars[0].availability_status = 'SOLD';
    await cache.invalidateCarMutation({ carId: 1, slug: cars[0].slug });

    const afterMutation = await request(app)
      .get('/api/v1/cars')
      .set('If-None-Match', res1.headers.etag);
    expect(afterMutation.status).toBe(200);
    expect(afterMutation.headers.etag).not.toBe(res1.headers.etag);
    expect(afterMutation.body.data).toHaveLength(7);
  });

  it('enforces private no-store cache headers on /api/v1/admin/* and no-store on errors', async () => {
    const { app } = buildPerfHarness();
    const token = await signAccessToken({ adminId: 1, role: 'SUPER_ADMIN', email: 'admin@autoza.local' });

    const adminRes = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.headers['cache-control']).toContain('private');
    expect(adminRes.headers['cache-control']).toContain('no-store');

    const errorRes = await request(app).get('/api/v1/does-not-exist');
    expect(errorRes.status).toBe(404);
    expect(errorRes.headers['cache-control']).toContain('no-store');
  });

  it('serves L1 hits with 0 Redis ops, triggers non-blocking SWR background refresh, and clears L1 on invalidation', async () => {
    const redis = createTrackedFakeRedis();
    let nowMs = 1_000_000;
    const viNow = vi.spyOn(Date, 'now').mockImplementation(() => nowMs);

    try {
      const cache = new CacheManager({
        redis,
        readyCheck: () => true,
        l1FreshMs: 5_000,
        l1NamespaceTtlMs: 2_000,
      });

      let version = 1;
      const fetcher = vi.fn(async () => {
        await new Promise((r) => setTimeout(r, 10));
        return { version };
      });

      const first = await cache.getOrSet('autoza:v1:cars:featured:v1:8', 60, fetcher, {
        staleTtlSeconds: 120,
      });
      expect(first).toEqual({ value: { version: 1 }, cacheStatus: 'MISS' });

      redis.resetStats();
      const l1Hit = await cache.getOrSet('autoza:v1:cars:featured:v1:8', 60, fetcher, {
        staleTtlSeconds: 120,
      });
      expect(l1Hit).toEqual({ value: { version: 1 }, cacheStatus: 'HIT' });
      expect(redis.getStats()).toEqual({ gets: 0, sets: 0 });

      // Advance past l1FreshMs (5s) into SWR window
      version = 2;
      nowMs += 6_000;
      const [s1, s2] = await Promise.all([
        cache.getOrSet('autoza:v1:cars:featured:v1:8', 60, fetcher, { staleTtlSeconds: 120 }),
        cache.getOrSet('autoza:v1:cars:featured:v1:8', 60, fetcher, { staleTtlSeconds: 120 }),
      ]);
      expect(s1.cacheStatus).toBe('STALE');
      expect(s1.value).toEqual({ version: 1 });
      expect(s2.cacheStatus).toBe('STALE');

      // Wait for background SWR revalidation (single-flight: only 1 extra fetcher call)
      await new Promise((r) => setTimeout(r, 30));
      expect(fetcher).toHaveBeenCalledTimes(2);

      const refreshed = await cache.getOrSet('autoza:v1:cars:featured:v1:8', 60, fetcher, {
        staleTtlSeconds: 120,
      });
      expect(refreshed).toEqual({ value: { version: 2 }, cacheStatus: 'HIT' });

      // Invalidation clears L1 & bumps Redis namespace
      await cache.invalidateCarMutation({ carId: 1 });
      expect(cache.l1Store.size).toBe(0);
    } finally {
      viNow.mockRestore();
    }
  });

  it('serves GET /api/v1/home bundle with 1 cached request, supports ETag 304, and invalidates on mutation', async () => {
    const { app, cache, cars } = buildPerfHarness();

    const home1 = await request(app).get('/api/v1/home');
    expect(home1.status).toBe(200);
    expect(home1.headers['x-cache']).toBe('MISS');
    expect(home1.headers['cache-control']).toContain('s-maxage=60');
    expect(home1.body.data.featuredCars).toHaveLength(4);
    expect(home1.body.data.latestCars).toHaveLength(8);
    expect(home1.body.data.discountedCars).toHaveLength(4);
    expect(home1.body.data.totalAvailable).toBe(8);

    const home2 = await request(app).get('/api/v1/home');
    expect(home2.headers['x-cache']).toBe('HIT');
    expect(home2.headers.etag).toBe(home1.headers.etag);

    const home304 = await request(app).get('/api/v1/home').set('If-None-Match', home1.headers.etag);
    expect(home304.status).toBe(304);

    cars[0].availability_status = 'SOLD';
    await cache.invalidateCarMutation({ carId: 1 });
    const home3 = await request(app).get('/api/v1/home');
    expect(home3.headers['x-cache']).toBe('MISS');
    expect(home3.body.data.totalAvailable).toBe(7);
  });

  it('uploads multiple Cloudinary files with bounded concurrency and cleans up all assets if any upload fails', async () => {
    const deletedIds = [];
    const activeUploads = { current: 0, maxObserved: 0 };
    let callCount = 0;

    const mediaSvc = createMediaService({
      db: { transaction: async (fn) => fn({}) },
      carsRepo: {
        findAdminCarById: async () => ({ id: 1, slug: 'c1', deleted_at: null }),
      },
      mediaRepo: {
        countImagesByCarId: async () => 0,
      },
      storage: {
        async uploadImage() {
          callCount += 1;
          const seq = callCount;
          activeUploads.current += 1;
          activeUploads.maxObserved = Math.max(activeUploads.maxObserved, activeUploads.current);
          await new Promise((r) => setTimeout(r, 20));
          activeUploads.current -= 1;
          if (seq === 4) {
            throw new Error('Simulated Cloudinary transient error');
          }
          return {
            provider: 'cloudinary',
            publicId: `img-${seq}`,
            url: `https://example.com/${seq}.webp`,
            width: 800,
            height: 600,
            fileSizeBytes: 50000,
            mimeType: 'image/webp',
          };
        },
        async deleteImage(publicId) {
          deletedIds.push(publicId);
        },
      },
    });

    await expect(
      mediaSvc.uploadCarImages({
        carId: 1,
        files: Array.from({ length: 5 }, () => ({ buffer: Buffer.from('x') })),
        adminId: 1,
      })
    ).rejects.toThrow('Simulated Cloudinary transient error');

    // Concurrency ran >1 upload in parallel (bounded <= 3) and cleaned up all succeeded assets
    expect(activeUploads.maxObserved).toBeGreaterThan(1);
    expect(activeUploads.maxObserved).toBeLessThanOrEqual(3);
    expect(deletedIds.length).toBeGreaterThanOrEqual(3);
  });

  it('executes audit log summary and paginated rows concurrently via Promise.all', async () => {
    let inFlight = 0;
    let maxParallel = 0;
    const auditSvc = createAuditService({
      auditRepo: {
        async countAuditLogSummary() {
          inFlight += 1;
          maxParallel = Math.max(maxParallel, inFlight);
          await new Promise((r) => setTimeout(r, 20));
          inFlight -= 1;
          return { totalAudit: 10, warningAudit: 2 };
        },
        async findAuditLogs() {
          inFlight += 1;
          maxParallel = Math.max(maxParallel, inFlight);
          await new Promise((r) => setTimeout(r, 20));
          inFlight -= 1;
          return { rows: [], total: 10 };
        },
      },
    });

    const res = await auditSvc.listLogs({ source: 'audit', page: 1, limit: 10 });
    expect(maxParallel).toBe(2);
    expect(res.summary.totalAudit).toBe(10);
  });
});
