import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { CacheManager } from '../../src/cache/cacheManager.js';
import { createAuthenticateAdmin } from '../../src/middlewares/authenticateAdmin.js';
import { signAccessToken } from '../../src/modules/auth/auth.service.js';
import { createAdminDashboardRouter } from '../../src/modules/dashboard/dashboard.routes.js';
import { createDashboardService } from '../../src/modules/dashboard/dashboard.service.js';
import { createAdminShowroomQueriesRouter } from '../../src/modules/showroomQueries/showroomQueries.admin.routes.js';
import { createPublicShowroomQueriesRouter } from '../../src/modules/showroomQueries/showroomQueries.public.routes.js';
import { createShowroomQueriesService } from '../../src/modules/showroomQueries/showroomQueries.service.js';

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
    async incr(key) {
      const next = Number(store.get(key) || 1) + 1;
      store.set(key, String(next));
      return next;
    },
  };
}

function createHarness() {
  const redis = createFakeRedis();
  const cache = new CacheManager({ redis, readyCheck: () => true });

  const cars = [
    {
      id: 101,
      slug: '2022-hyundai-creta-sx-101',
      name: '2022 Hyundai Creta SX',
      publication_status: 'PUBLISHED',
      availability_status: 'AVAILABLE',
      is_featured: true,
      selling_price: '1200000.00',
      brand_name: 'Hyundai',
      created_at: '2026-12-01T10:00:00.000Z',
      updated_at: '2026-12-01T10:00:00.000Z',
      deleted_at: null,
    },
    {
      id: 102,
      slug: '2020-maruti-baleno-sold-102',
      name: '2020 Maruti Baleno',
      publication_status: 'PUBLISHED',
      availability_status: 'SOLD',
      is_featured: false,
      selling_price: '650000.00',
      brand_name: 'Maruti Suzuki',
      created_at: '2026-11-15T10:00:00.000Z',
      updated_at: '2026-12-05T10:00:00.000Z',
      deleted_at: null,
    },
  ];

  const queries = [];
  const auditLogs = [];
  let nextId = 1;

  const carsRepo = {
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

  const queriesRepo = {
    async createQuery(_db, data) {
      const car = data.carId ? cars.find((c) => c.id === data.carId) : null;
      const now = new Date().toISOString();
      const row = {
        id: nextId++,
        car_id: data.carId ?? null,
        car_name: car?.name ?? null,
        car_slug: car?.slug ?? null,
        customer_name: data.customerName,
        customer_phone_masked: data.customerPhoneMasked,
        service_interest: data.serviceInterest,
        message: data.message ?? null,
        status: data.status || 'NEW',
        created_at: now,
        updated_at: now,
      };
      queries.push(row);
      return row;
    },
    async findById(_db, queryId) {
      return queries.find((q) => q.id === Number(queryId)) || null;
    },
    async updateStatus(_db, queryId, status) {
      const row = queries.find((q) => q.id === Number(queryId));
      if (!row) return null;
      row.status = status;
      row.updated_at = new Date().toISOString();
      return row;
    },
    async findQueries(_db, { status = 'all', search = '', offset = 0, limit = 20 }) {
      const summary = {
        totalQueries: queries.length,
        newCount: queries.filter((q) => q.status === 'NEW').length,
        contactedCount: queries.filter((q) => q.status === 'CONTACTED').length,
        resolvedCount: queries.filter((q) => q.status === 'RESOLVED').length,
      };
      let filtered = [...queries].reverse();
      if (status !== 'all') {
        filtered = filtered.filter((q) => q.status === status);
      }
      if (search) {
        const needle = search.toLowerCase();
        filtered = filtered.filter((q) =>
          [q.customer_name, q.service_interest, q.message, q.car_name]
            .filter(Boolean)
            .some((val) => val.toLowerCase().includes(needle))
        );
      }
      return {
        rows: filtered.slice(offset, offset + limit),
        total: filtered.length,
        summary,
      };
    },
  };

  const auditSvc = {
    async record(_executor, entry) {
      auditLogs.push(entry);
    },
  };

  const dashboardRepo = {
    async getInventoryCounts() {
      return [{ publication_status: 'PUBLISHED', availability_status: 'AVAILABLE', is_featured: true, count: 1 }];
    },
    async getRecentCars() {
      return [cars[0]];
    },
    async getInquiryMetrics() {
      return { totalInquiries: 0, inquiriesLast7Days: 0 };
    },
    async getShowroomQueryMetrics() {
      return {
        totalQueries: queries.length,
        newQueries: queries.filter((q) => q.status === 'NEW').length,
        queriesLast7Days: queries.length,
      };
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

  const queriesSvc = createShowroomQueriesService({
    db: {},
    carsRepo,
    queriesRepo,
    auditSvc,
    cache,
  });
  const dashboardSvc = createDashboardService({ dashboardRepo, cache });

  const app = createApp({
    publicShowroomQueriesRouter: createPublicShowroomQueriesRouter({
      queriesSvc,
      limiter: (_req, _res, next) => next(),
    }),
    adminShowroomQueriesRouter: createAdminShowroomQueriesRouter({
      queriesSvc,
      authMiddleware,
    }),
    adminDashboardRouter: createAdminDashboardRouter({ dashboardSvc, authMiddleware }),
  });

  return { app, queries, auditLogs };
}

describe('Showroom Queries End-to-End Integration', () => {
  it('saves general & vehicle-specific showroom enquiries, masks phone numbers, and exposes them to SuperAdmin', async () => {
    const { app, auditLogs } = createHarness();
    const token = await signAccessToken({ adminId: 1, role: 'SUPER_ADMIN', email: 'admin@autoza.local' });

    // Unauthenticated admin access rejected
    const unauthRes = await request(app).get('/api/v1/admin/showroom-queries');
    expect(unauthRes.status).toBe(401);

    // Honeypot rejected
    const spamRes = await request(app).post('/api/v1/showroom-queries').send({
      customer_name: 'Spam Bot',
      customer_phone: '9876543210',
      service_interest: 'Buy / Test Drive a Car',
      website: 'https://spam.invalid',
    });
    expect(spamRes.status).toBe(400);

    // Sold vehicle rejected cleanly
    const soldRes = await request(app).post('/api/v1/showroom-queries').send({
      customer_name: 'Buyer One',
      customer_phone: '9876543210',
      service_interest: 'Buy / Test Drive a Car',
      car_id: 102,
    });
    expect(soldRes.status).toBe(409);

    // General Showroom Enquiry (no car_id) accepted
    const generalRes = await request(app).post('/api/v1/showroom-queries').send({
      customer_name: 'Hello\r\nUser',
      customer_phone: '987656789',
      service_interest: 'Buy / Test Drive a Car',
      car_id: null,
      message: 'Need test drive slot tomorrow morning',
    });
    expect(generalRes.status).toBe(201);
    expect(generalRes.body.data.customerName).toBe('Hello User');
    expect(generalRes.body.data.customerPhoneMasked).toBe('*****6789');
    expect(generalRes.body.data.carId).toBeNull();
    expect(generalRes.body.data.status).toBe('NEW');

    // Car-specific Showroom Enquiry accepted
    const carRes = await request(app).post('/api/v1/showroom-queries').send({
      customer_name: 'Rohan Das',
      customer_phone: '+91 9876543210',
      service_interest: 'Car Re-Finance / Loan',
      car_id: 101,
      message: 'Looking for 80% refinance quote',
    });
    expect(carRes.status).toBe(201);
    expect(carRes.body.data.carName).toBe('2022 Hyundai Creta SX');

    // Admin fetches queries
    const listRes = await request(app)
      .get('/api/v1/admin/showroom-queries?status=NEW')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(2);
    expect(listRes.body.meta.summary).toEqual({
      totalQueries: 2,
      newCount: 2,
      contactedCount: 0,
      resolvedCount: 0,
    });

    // Admin dashboard reflects showroom query KPIs
    const dashRes = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.showroomQueries).toEqual({
      totalQueries: 2,
      newQueries: 2,
      queriesLast7Days: 2,
    });

    // Admin updates query status + records audit log
    const patchRes = await request(app)
      .patch(`/api/v1/admin/showroom-queries/${generalRes.body.data.id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CONTACTED' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.status).toBe('CONTACTED');
    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0].action).toBe('SHOWROOM_QUERY_STATUS_UPDATED');

    // Filter by RESOLVED returns 0, CONTACTED returns 1
    const contactedRes = await request(app)
      .get('/api/v1/admin/showroom-queries?status=CONTACTED')
      .set('Authorization', `Bearer ${token}`);
    expect(contactedRes.body.data).toHaveLength(1);
    expect(contactedRes.body.data[0].id).toBe(generalRes.body.data.id);

    // OpenAPI spec advertises endpoints
    const specRes = await request(app).get('/api/v1/openapi.json');
    expect(specRes.status).toBe(200);
    expect(specRes.body.paths['/showroom-queries']).toBeDefined();
    expect(specRes.body.paths['/admin/showroom-queries']).toBeDefined();
    expect(specRes.body.paths['/admin/showroom-queries/{queryId}/status']).toBeDefined();
  });
});
