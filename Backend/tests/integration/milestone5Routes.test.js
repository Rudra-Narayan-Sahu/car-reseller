import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { CacheManager } from '../../src/cache/cacheManager.js';
import { WhatsAppAdapter } from '../../src/integrations/whatsapp/whatsappAdapter.js';
import { createAuthenticateAdmin } from '../../src/middlewares/authenticateAdmin.js';
import { signAccessToken } from '../../src/modules/auth/auth.service.js';
import { createAdminDashboardRouter } from '../../src/modules/dashboard/dashboard.routes.js';
import { createDashboardService } from '../../src/modules/dashboard/dashboard.service.js';
import { createAdminInquiriesRouter } from '../../src/modules/inquiries/inquiries.admin.routes.js';
import { createPublicInquiriesRouter } from '../../src/modules/inquiries/inquiries.public.routes.js';
import { createInquiriesService } from '../../src/modules/inquiries/inquiries.service.js';
import { createRecommendationRouter } from '../../src/modules/recommendations/recommendation.routes.js';
import { createRecommendationService } from '../../src/modules/recommendations/recommendation.service.js';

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
    async incr(key) {
      const next = Number(store.get(key) || 1) + 1;
      store.set(key, String(next));
      return next;
    },
  };
}

function createMilestone5Harness() {
  const redis = createFakeRedis();
  const cache = new CacheManager({ redis, readyCheck: () => true });

  const cars = [
    {
      id: 101,
      slug: '2022-hyundai-creta-sx-101',
      name: '2022 Hyundai Creta SX',
      model: 'Creta',
      brand_id: 2,
      brand_name: 'Hyundai',
      brand_slug: 'hyundai',
      category_id: 3,
      category_name: 'SUV',
      category_slug: 'suv',
      fuel_type_id: 1,
      fuel_type_code: 'PETROL',
      fuel_type_name: 'Petrol',
      transmission_type_id: 2,
      transmission_type_code: 'AUTOMATIC',
      transmission_type_name: 'Automatic',
      manufacturing_year: 2022,
      kilometers_driven: 22000,
      selling_price: '1200000.00',
      is_negotiable: true,
      publication_status: 'PUBLISHED',
      availability_status: 'AVAILABLE',
      is_featured: true,
      published_at: '2026-12-01T10:00:00.000Z',
      created_at: '2026-12-01T09:00:00.000Z',
      updated_at: '2026-12-01T10:00:00.000Z',
      deleted_at: null,
      primary_image: null,
    },
    {
      id: 102,
      slug: '2020-maruti-baleno-sold-102',
      name: '2020 Maruti Baleno',
      model: 'Baleno',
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
      created_at: '2026-11-15T09:00:00.000Z',
      updated_at: '2026-12-05T10:00:00.000Z',
      deleted_at: null,
      primary_image: null,
    },
    {
      id: 103,
      slug: '2023-tata-nexon-draft-103',
      name: '2023 Tata Nexon Draft',
      model: 'Nexon',
      brand_id: 3,
      brand_name: 'Tata',
      brand_slug: 'tata',
      category_id: 3,
      category_name: 'SUV',
      category_slug: 'suv',
      fuel_type_id: 2,
      fuel_type_code: 'DIESEL',
      fuel_type_name: 'Diesel',
      transmission_type_id: 1,
      transmission_type_code: 'MANUAL',
      transmission_type_name: 'Manual',
      manufacturing_year: 2023,
      kilometers_driven: 8000,
      selling_price: '1100000.00',
      is_negotiable: true,
      publication_status: 'DRAFT',
      availability_status: 'AVAILABLE',
      is_featured: false,
      published_at: null,
      created_at: '2026-12-10T09:00:00.000Z',
      updated_at: '2026-12-10T09:00:00.000Z',
      deleted_at: null,
      primary_image: null,
    },
  ];

  const inquiries = [];
  let nextInquiryId = 1;

  const carsRepo = {
    async findAllAvailableForRecommendations() {
      return cars.filter(
        (c) => c.publication_status === 'PUBLISHED' && c.availability_status === 'AVAILABLE' && !c.deleted_at
      );
    },
    async findPublicCarByIdOrSlug(_db, idOrSlug) {
      return (
        cars.find(
          (c) =>
            c.publication_status === 'PUBLISHED' &&
            !c.deleted_at &&
            c.id === Number(idOrSlug)
        ) || null
      );
    },
  };

  const inquiriesRepo = {
    async createInquiry(_db, data) {
      const row = {
        id: nextInquiryId++,
        car_id: data.carId,
        channel: data.channel,
        customer_name: data.customerName,
        customer_phone_masked: data.customerPhoneMasked,
        message_preview: data.messagePreview,
        status: data.status,
        created_at: new Date().toISOString(),
      };
      inquiries.push(row);
      return row;
    },
    async findInquiries(_db, { carId, offset = 0, limit = 20 }) {
      const filtered = carId ? inquiries.filter((i) => i.car_id === carId) : inquiries;
      const hydrated = [...filtered].reverse().map((i) => {
        const car = cars.find((c) => c.id === i.car_id);
        return { ...i, car_name: car?.name ?? null, car_slug: car?.slug ?? null };
      });
      return { rows: hydrated.slice(offset, offset + limit), total: hydrated.length };
    },
  };

  const dashboardRepo = {
    async getInventoryCounts() {
      return cars.map((c) => ({
        publication_status: c.publication_status,
        availability_status: c.availability_status,
        is_featured: c.is_featured,
        count: 1,
      }));
    },
    async getRecentCars(_db, { limit = 5 }) {
      return cars.slice(0, limit);
    },
    async getInquiryMetrics() {
      return { totalInquiries: inquiries.length, inquiriesLast7Days: inquiries.length };
    },
  };

  const authMiddleware = createAuthenticateAdmin({
    findAdminById: async (id) => ({
      id,
      email: 'admin@autoza.local',
      full_name: 'Super Admin',
      role: 'SUPER_ADMIN',
      is_active: true,
    }),
  });

  const recSvc = createRecommendationService({ carsRepo, cache });
  const inquiriesSvc = createInquiriesService({
    carsRepo,
    inquiriesRepo,
    whatsapp: new WhatsAppAdapter({ businessPhone: '919876543210' }),
    cache,
  });
  const dashboardSvc = createDashboardService({ dashboardRepo, cache });

  const app = createApp({
    recommendationRouter: createRecommendationRouter({ recSvc }),
    publicInquiriesRouter: createPublicInquiriesRouter({ inquiriesSvc, limiter: (_req, _res, next) => next() }),
    adminInquiriesRouter: createAdminInquiriesRouter({ inquiriesSvc, authMiddleware }),
    adminDashboardRouter: createAdminDashboardRouter({ dashboardSvc, authMiddleware }),
  });

  return { app, inquiries };
}

describe('Milestone 5 HTTP Integration (Recommendations, Dashboard, WhatsApp & OpenAPI)', () => {
  it('GET /api/v1/recommendations returns scored matches and caches results', async () => {
    const { app } = createMilestone5Harness();

    const res1 = await request(app).get('/api/v1/recommendations?budget=1250000&fuel=PETROL&category=suv');
    expect(res1.status).toBe(200);
    expect(res1.headers['x-cache']).toBe('MISS');
    expect(res1.body.meta.isFallback).toBe(false);
    expect(res1.body.data[0].id).toBe(101);
    expect(res1.body.data[0].matchPercentage).toBe(100);

    const res2 = await request(app).get('/api/v1/recommendations?budget=1250000&fuel=PETROL&category=suv');
    expect(res2.headers['x-cache']).toBe('HIT');

    const fallbackRes = await request(app).get('/api/v1/recommendations?budget=100000&min_year=2026');
    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.meta.isFallback).toBe(true);
  });

  it('POST /api/v1/inquiries/whatsapp logs masked inquiry, blocks SOLD (409) & DRAFT (404), and updates dashboard', async () => {
    const { app } = createMilestone5Harness();
    const token = await signAccessToken({ adminId: 1, role: 'SUPER_ADMIN', email: 'admin@autoza.local' });

    // Sold car -> 409 Conflict
    const soldRes = await request(app).post('/api/v1/inquiries/whatsapp').send({ car_id: 102 });
    expect(soldRes.status).toBe(409);

    // Draft car -> 404 Not Found
    const draftRes = await request(app).post('/api/v1/inquiries/whatsapp').send({ car_id: 103 });
    expect(draftRes.status).toBe(404);

    // Dashboard before inquiry (MISS -> cached)
    const dash1 = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(dash1.status).toBe(200);
    expect(dash1.headers['x-cache']).toBe('MISS');
    expect(dash1.body.data.inventory).toEqual({
      totalListed: 3,
      available: 1,
      sold: 1,
      draft: 1,
      featured: 1,
    });
    expect(dash1.body.data.inquiries.totalInquiries).toBe(0);

    // Honeypot filled by spam bot -> rejected with 400
    const botRes = await request(app).post('/api/v1/inquiries/whatsapp').send({
      car_id: 101,
      customer_name: 'Spam Bot',
      website: 'https://spam.example.com',
    });
    expect(botRes.status).toBe(400);

    // Available car inquiry -> 201 + wa.me URL + invalidates dashboard cache
    const okRes = await request(app).post('/api/v1/inquiries/whatsapp').send({
      car_id: 101,
      customer_name: 'Rohan\r\nInjected',
      customer_phone: '+91 9876543210',
      note: 'Interested in\n\x00inspection',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.whatsappUrl).toContain('https://wa.me/919876543210?text=');
    expect(okRes.body.data.whatsappUrl).not.toContain('%0D%0A');

    // Admin reads inquiries with masked phone
    const listInq = await request(app)
      .get('/api/v1/admin/inquiries')
      .set('Authorization', `Bearer ${token}`);
    expect(listInq.status).toBe(200);
    expect(listInq.body.data[0].customerPhoneMasked).toBe('********3210');

    // Dashboard after inquiry reflects updated count (invalidated -> MISS -> fresh)
    const dash2 = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(dash2.headers['x-cache']).toBe('MISS');
    expect(dash2.body.data.inquiries.totalInquiries).toBe(1);
  });

  it('serves OpenAPI 3.0 JSON and Swagger UI docs', async () => {
    const { app } = createMilestone5Harness();

    const specRes = await request(app).get('/api/v1/openapi.json');
    expect(specRes.status).toBe(200);
    expect(specRes.body.openapi).toBe('3.0.3');
    expect(specRes.body.paths['/recommendations']).toBeDefined();
    expect(specRes.body.paths['/inquiries/whatsapp']).toBeDefined();
    expect(specRes.body.paths['/admin/dashboard']).toBeDefined();

    const docsRes = await request(app).get('/api/v1/docs/');
    expect(docsRes.status).toBe(200);
    expect(docsRes.text).toContain('Autoza API Docs');
    expect(docsRes.text).toContain('id="swagger-ui"');
  });
});
