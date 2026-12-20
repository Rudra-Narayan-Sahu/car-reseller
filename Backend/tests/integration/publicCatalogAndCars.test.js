import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { CacheManager } from '../../src/cache/cacheManager.js';
import { createPublicCarsRouter } from '../../src/modules/cars/cars.public.routes.js';
import { createPublicCarsService } from '../../src/modules/cars/cars.public.service.js';
import { createCatalogRouter } from '../../src/modules/catalog/catalog.routes.js';
import { createCatalogService } from '../../src/modules/catalog/catalog.service.js';

function createFakeRedis() {
  const store = new Map();
  return {
    store,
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

function createPublicTestHarness() {
  let redisUp = true;
  let detailDbCalls = 0;
  let similarDbCalls = 0;
  const fakeRedis = createFakeRedis();
  const cache = new CacheManager({
    redis: fakeRedis,
    readyCheck: () => redisUp,
    logger: { warn: () => {}, error: () => {} },
  });

  const categories = [
    { id: 1, name: 'Hatchback', slug: 'hatchback', display_order: 1, is_active: true },
    { id: 3, name: 'SUV', slug: 'suv', display_order: 3, is_active: true },
  ];
  const brands = [
    { id: 1, name: 'Maruti Suzuki', slug: 'maruti-suzuki', logo_url: null, is_active: true },
    { id: 2, name: 'Hyundai', slug: 'hyundai', logo_url: null, is_active: true },
  ];
  const fuels = [
    { id: 1, code: 'PETROL', name: 'Petrol' },
    { id: 2, code: 'DIESEL', name: 'Diesel' },
  ];
  const transmissions = [
    { id: 1, code: 'MANUAL', name: 'Manual' },
    { id: 2, code: 'AUTOMATIC', name: 'Automatic' },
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
      is_negotiable: true,
      publication_status: 'PUBLISHED',
      availability_status: 'AVAILABLE',
      is_featured: true,
      published_at: '2026-12-01T10:00:00.000Z',
      sold_at: null,
      deleted_at: null,
      created_by_admin_id: 1,
      primary_image: { image_url: 'https://cdn.example/creta.webp', width: 1200, height: 800 },
      images: [{ id: 1, image_url: 'https://cdn.example/creta.webp', width: 1200, height: 800, is_primary: true, display_order: 0 }],
    },
    {
      id: 102,
      slug: '2021-hyundai-venue-s-102',
      name: '2021 Hyundai Venue S',
      model: 'Venue',
      variant: 'S Diesel',
      brand_id: 2,
      brand_name: 'Hyundai',
      brand_slug: 'hyundai',
      category_id: 3,
      category_name: 'SUV',
      category_slug: 'suv',
      fuel_type_id: 2,
      fuel_type_code: 'DIESEL',
      fuel_type_name: 'Diesel',
      transmission_type_id: 2,
      transmission_type_code: 'AUTOMATIC',
      transmission_type_name: 'Automatic',
      manufacturing_year: 2021,
      kilometers_driven: 35000,
      selling_price: '1050000.00',
      is_negotiable: false,
      publication_status: 'PUBLISHED',
      availability_status: 'AVAILABLE',
      is_featured: false,
      published_at: '2026-12-02T10:00:00.000Z',
      sold_at: null,
      deleted_at: null,
      created_by_admin_id: 1,
      primary_image: { image_url: 'https://cdn.example/venue.webp', width: 1200, height: 800 },
      images: [{ id: 2, image_url: 'https://cdn.example/venue.webp', width: 1200, height: 800, is_primary: true, display_order: 0 }],
    },
    {
      id: 103,
      slug: '2020-maruti-baleno-103',
      name: '2020 Maruti Baleno',
      model: 'Baleno',
      variant: 'Zeta',
      brand_id: 1,
      brand_name: 'Maruti Suzuki',
      brand_slug: 'maruti-suzuki',
      category_id: 1,
      category_name: 'Hatchback',
      category_slug: 'hatchback',
      fuel_type_id: 1,
      fuel_type_code: 'PETROL',
      fuel_type_name: 'Petrol',
      transmission_type_id: 1,
      transmission_type_code: 'MANUAL',
      transmission_type_name: 'Manual',
      manufacturing_year: 2020,
      kilometers_driven: 40000,
      selling_price: '650000.00',
      is_negotiable: true,
      publication_status: 'PUBLISHED',
      availability_status: 'SOLD',
      is_featured: false,
      published_at: '2026-11-15T10:00:00.000Z',
      sold_at: '2026-12-05T10:00:00.000Z',
      deleted_at: null,
      created_by_admin_id: 1,
      primary_image: null,
      images: [],
    },
    {
      id: 104,
      slug: '2023-hyundai-verna-draft-104',
      name: '2023 Hyundai Verna Draft',
      model: 'Verna',
      variant: 'SX',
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
      manufacturing_year: 2023,
      kilometers_driven: 5000,
      selling_price: '1400000.00',
      is_negotiable: true,
      publication_status: 'DRAFT',
      availability_status: 'AVAILABLE',
      is_featured: false,
      published_at: null,
      sold_at: null,
      deleted_at: null,
      created_by_admin_id: 1,
      primary_image: null,
      images: [],
    },
    {
      id: 105,
      slug: '2019-hyundai-i20-archived-105',
      name: '2019 Hyundai i20 Archived',
      model: 'i20',
      variant: 'Sportz',
      brand_id: 2,
      brand_name: 'Hyundai',
      brand_slug: 'hyundai',
      category_id: 1,
      category_name: 'Hatchback',
      category_slug: 'hatchback',
      fuel_type_id: 1,
      fuel_type_code: 'PETROL',
      fuel_type_name: 'Petrol',
      transmission_type_id: 1,
      transmission_type_code: 'MANUAL',
      transmission_type_name: 'Manual',
      manufacturing_year: 2019,
      kilometers_driven: 48000,
      selling_price: '550000.00',
      is_negotiable: true,
      publication_status: 'ARCHIVED',
      availability_status: 'AVAILABLE',
      is_featured: false,
      published_at: '2026-10-01T10:00:00.000Z',
      sold_at: null,
      deleted_at: '2026-12-06T10:00:00.000Z',
      created_by_admin_id: 1,
      primary_image: null,
      images: [],
    },
  ];

  const isPublicAvailable = (c) =>
    c.publication_status === 'PUBLISHED' && c.availability_status === 'AVAILABLE' && !c.deleted_at;

  const catalogRepo = {
    async findAllCategories() {
      return categories;
    },
    async findAllBrands(_db, { withCounts = false } = {}) {
      if (!withCounts) return brands;
      return brands.map((b) => ({
        ...b,
        available_count: cars.filter((c) => c.brand_id === b.id && isPublicAvailable(c)).length,
      }));
    },
    async findAllFuelTypes() {
      return fuels;
    },
    async findAllTransmissionTypes() {
      return transmissions;
    },
  };

  const carsRepo = {
    async findPublicCars(_db, filters, { limit = 12, offset = 0, sort = 'newest' }) {
      let rows = cars.filter(isPublicAvailable);
      if (filters.minPrice !== undefined) rows = rows.filter((c) => Number(c.selling_price) >= filters.minPrice);
      if (filters.maxPrice !== undefined) rows = rows.filter((c) => Number(c.selling_price) <= filters.maxPrice);
      if (filters.fuelCode) rows = rows.filter((c) => c.fuel_type_code === filters.fuelCode.toUpperCase());
      if (filters.categorySlug) rows = rows.filter((c) => c.category_slug === filters.categorySlug);
      if (filters.brandSlug) rows = rows.filter((c) => c.brand_slug === filters.brandSlug);
      if (filters.q) {
        const needle = filters.q.toLowerCase();
        rows = rows.filter(
          (c) =>
            c.name.toLowerCase().includes(needle) ||
            c.model.toLowerCase().includes(needle) ||
            c.brand_name.toLowerCase().includes(needle)
        );
      }

      if (sort === 'price_asc') rows.sort((a, b) => Number(a.selling_price) - Number(b.selling_price));
      else if (sort === 'price_desc') rows.sort((a, b) => Number(b.selling_price) - Number(a.selling_price));
      else rows.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));

      return { rows: rows.slice(offset, offset + limit), total: rows.length };
    },

    async findFeaturedCars(_db, limit) {
      return cars.filter((c) => isPublicAvailable(c) && c.is_featured).slice(0, limit);
    },

    async findPublicCarByIdOrSlug(_db, idOrSlug) {
      detailDbCalls += 1;
      const isNum = /^\d+$/.test(String(idOrSlug));
      return (
        cars.find(
          (c) =>
            c.publication_status === 'PUBLISHED' &&
            !c.deleted_at &&
            (isNum
              ? c.id === Number(idOrSlug)
              : c.slug.toLowerCase() === String(idOrSlug).toLowerCase())
        ) || null
      );
    },

    async findSimilarCars(_db, { carId, categoryId, sellingPrice, limit }) {
      similarDbCalls += 1;
      const target = Number(sellingPrice);
      return cars
        .filter(
          (c) =>
            isPublicAvailable(c) &&
            c.id !== carId &&
            c.category_id === categoryId &&
            Number(c.selling_price) >= target * 0.75 &&
            Number(c.selling_price) <= target * 1.25
        )
        .slice(0, limit);
    },
  };

  const catalogSvc = createCatalogService({ catalogRepo, cache });
  const publicCarsSvc = createPublicCarsService({ carsRepo, cache });

  const app = createApp({
    catalogRouter: createCatalogRouter({ catalogSvc }),
    publicCarsRouter: createPublicCarsRouter({ carsSvc: publicCarsSvc }),
  });

  return {
    app,
    cars,
    cache,
    getDbCounts() {
      return { detailDbCalls, similarDbCalls };
    },
    setRedisUp(flag) {
      redisUp = flag;
    },
  };
}

describe('Public Catalog & Cars HTTP Integration (Milestone 4)', () => {
  it('serves catalog lookups with accurate available counts and Redis HIT caching', async () => {
    const { app } = createPublicTestHarness();

    const brands1 = await request(app).get('/api/v1/brands?with_counts=true');
    expect(brands1.status).toBe(200);
    expect(brands1.headers['x-cache']).toBe('MISS');
    expect(brands1.body.data).toEqual([
      expect.objectContaining({ slug: 'maruti-suzuki', availableCount: 0 }), // 103 is SOLD
      expect.objectContaining({ slug: 'hyundai', availableCount: 2 }), // 101 & 102 only (104 DRAFT, 105 ARCHIVED)
    ]);

    const brands2 = await request(app).get('/api/v1/brands?with_counts=true');
    expect(brands2.headers['x-cache']).toBe('HIT');

    const metaRes = await request(app).get('/api/v1/filters/metadata');
    expect(metaRes.status).toBe(200);
    expect(metaRes.body.data.fuelTypes).toHaveLength(2);
    expect(metaRes.body.data.transmissionTypes).toHaveLength(2);
  });

  it('filters, searches, and excludes SOLD/DRAFT/ARCHIVED from listings while isolating admin fields', async () => {
    const { app } = createPublicTestHarness();

    const listRes = await request(app).get('/api/v1/cars?sort=price_asc');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.map((c) => c.id)).toEqual([102, 101]);
    expect(listRes.body.data[0].createdByAdminId).toBeUndefined();
    expect(listRes.body.data[0].deletedAt).toBeUndefined();
    expect(listRes.body.data[0].publicationStatus).toBeUndefined();

    // Filter by fuel=petrol
    const petrolRes = await request(app).get('/api/v1/cars?fuel=petrol');
    expect(petrolRes.body.data.map((c) => c.id)).toEqual([101]);

    // Invalid budget range -> 400
    const badRange = await request(app).get('/api/v1/cars?min_price=1500000&max_price=500000');
    expect(badRange.status).toBe(400);

    // Search requires q
    const emptySearch = await request(app).get('/api/v1/cars/search');
    expect(emptySearch.status).toBe(400);

    const searchRes = await request(app).get('/api/v1/cars/search?q=Venue');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.map((c) => c.id)).toEqual([102]);

    // Featured returns only featured available
    const featuredRes = await request(app).get('/api/v1/cars/featured');
    expect(featuredRes.status).toBe(200);
    expect(featuredRes.body.data.map((c) => c.id)).toEqual([101]);
  });

  it('keeps direct detail URLs viewable with SOLD status while returning 404 for DRAFT and ARCHIVED', async () => {
    const { app } = createPublicTestHarness();

    // Sold car viewable directly by slug (for Sold banner)
    const soldDetail = await request(app).get('/api/v1/cars/2020-maruti-baleno-103');
    expect(soldDetail.status).toBe(200);
    expect(soldDetail.body.data.availabilityStatus).toBe('SOLD');
    expect(soldDetail.body.data.soldAt).toBeTruthy();

    // Draft and archived cars return 404 publicly
    const draftDetail = await request(app).get('/api/v1/cars/104');
    expect(draftDetail.status).toBe(404);

    const archivedDetail = await request(app).get('/api/v1/cars/2019-hyundai-i20-archived-105');
    expect(archivedDetail.status).toBe(404);

    // Similar cars for Creta (101) returns Venue (102)
    const similarRes = await request(app).get('/api/v1/cars/101/similar');
    expect(similarRes.status).toBe(200);
    expect(similarRes.body.data.map((c) => c.id)).toEqual([102]);
  });

  it('invalidates cached listings after mutation and falls back to TiDB when Redis is down', async () => {
    const { app, cars, cache, setRedisUp } = createPublicTestHarness();

    const first = await request(app).get('/api/v1/cars');
    expect(first.headers['x-cache']).toBe('MISS');
    expect(first.body.data).toHaveLength(2);

    const second = await request(app).get('/api/v1/cars');
    expect(second.headers['x-cache']).toBe('HIT');

    // Simulate admin marking car 102 SOLD and committing + invalidating cache
    cars[1].availability_status = 'SOLD';
    await cache.invalidateCarMutation({ carId: 102, slug: cars[1].slug });

    const afterInvalidation = await request(app).get('/api/v1/cars');
    expect(afterInvalidation.headers['x-cache']).toBe('MISS');
    expect(afterInvalidation.body.data.map((c) => c.id)).toEqual([101]);

    // Redis outage fallback -> 200 BYPASS directly from TiDB repo
    setRedisUp(false);
    const bypassRes = await request(app).get('/api/v1/cars');
    expect(bypassRes.status).toBe(200);
    expect(bypassRes.headers['x-cache']).toBe('BYPASS');
    expect(bypassRes.body.data.map((c) => c.id)).toEqual([101]);
  });

  it('invalidates padded-ID & mixed-case slug detail caches after SOLD/archive and serves /similar HIT with 0 DB queries', async () => {
    const { app, cars, cache, getDbCounts } = createPublicTestHarness();

    // Zero-padded ID & uppercase slug hit canonical cached key cleanly
    const paddedMiss = await request(app).get('/api/v1/cars/0101');
    expect(paddedMiss.status).toBe(200);
    expect(paddedMiss.headers['x-cache']).toBe('MISS');
    expect(paddedMiss.body.data.availabilityStatus).toBe('AVAILABLE');

    const upperSlugHit = await request(app).get('/api/v1/cars/2022-HYUNDAI-CRETA-SX-101');
    expect(upperSlugHit.status).toBe(200);
    expect(upperSlugHit.body.data.availabilityStatus).toBe('AVAILABLE');

    // Canonical integer HIT
    const canonicalHit = await request(app).get('/api/v1/cars/101');
    expect(canonicalHit.headers['x-cache']).toBe('HIT');

    // Similar cars caches first lookup and serves repeat HIT with 0 DB queries
    const beforeSim = getDbCounts();
    const sim1 = await request(app).get('/api/v1/cars/101/similar');
    expect(sim1.status).toBe(200);
    expect(sim1.headers['x-cache']).toBe('MISS');
    const afterSim1 = getDbCounts();
    expect(afterSim1.detailDbCalls).toBe(beforeSim.detailDbCalls + 1);
    expect(afterSim1.similarDbCalls).toBe(beforeSim.similarDbCalls + 1);

    const sim2 = await request(app).get('/api/v1/cars/101/similar');
    expect(sim2.status).toBe(200);
    expect(sim2.headers['x-cache']).toBe('HIT');
    expect(getDbCounts()).toEqual(afterSim1);

    // Mutate car 101 to SOLD and invalidate -> padded-ID & mixed-case slug must NOT serve stale AVAILABLE
    cars[0].availability_status = 'SOLD';
    cars[0].sold_at = new Date().toISOString();
    await cache.invalidateCarMutation({ carId: 101, slug: cars[0].slug });

    const paddedAfterSold = await request(app).get('/api/v1/cars/0101');
    expect(paddedAfterSold.status).toBe(200);
    expect(paddedAfterSold.headers['x-cache']).toBe('MISS');
    expect(paddedAfterSold.body.data.availabilityStatus).toBe('SOLD');

    const upperAfterSold = await request(app).get('/api/v1/cars/2022-HYUNDAI-CRETA-SX-101');
    expect(upperAfterSold.status).toBe(200);
    expect(upperAfterSold.body.data.availabilityStatus).toBe('SOLD');

    // Archive car 101 -> padded-ID returns 404
    cars[0].deleted_at = new Date().toISOString();
    await cache.invalidateCarMutation({ carId: 101, slug: cars[0].slug });
    const paddedArchived = await request(app).get('/api/v1/cars/0101');
    expect(paddedArchived.status).toBe(404);
  });
});
