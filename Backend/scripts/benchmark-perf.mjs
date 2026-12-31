process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'silent';
import http from 'node:http';
import { performance } from 'node:perf_hooks';
import zlib from 'node:zlib';

import { createApp } from '../src/app.js';
import { CacheManager } from '../src/cache/cacheManager.js';
import { createAuditService } from '../src/modules/audit/audit.service.js';
import { createPublicCarsController } from '../src/modules/cars/cars.public.controller.js';
import { createPublicCarsRouter } from '../src/modules/cars/cars.public.routes.js';
import { createPublicCarsService } from '../src/modules/cars/cars.public.service.js';
import { createCatalogController } from '../src/modules/catalog/catalog.controller.js';
import { createCatalogRouter } from '../src/modules/catalog/catalog.routes.js';
import { createCatalogService } from '../src/modules/catalog/catalog.service.js';
import { createMediaService } from '../src/modules/media/media.service.js';

const REDIS_RTT_MS = Number(process.env.BENCH_REDIS_MS ?? 18);
const TIDB_QUERY_MS = Number(process.env.BENCH_DB_MS ?? 10);
const CLOUDINARY_UPLOAD_MS = Number(process.env.BENCH_UPLOAD_MS ?? 35);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function summarizeLatencies(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    avgMs: Number((sum / (sorted.length || 1)).toFixed(2)),
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
  };
}

function createRealisticRedisMock() {
  const store = new Map();
  let redisOps = 0;

  async function rtt() {
    redisOps += 1;
    if (REDIS_RTT_MS > 0) await sleep(REDIS_RTT_MS);
  }

  return {
    getOpCount: () => redisOps,
    resetOpCount: () => {
      redisOps = 0;
    },
    async get(key) {
      await rtt();
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, value) {
      await rtt();
      store.set(key, String(value));
      return 'OK';
    },
    async incr(key) {
      await rtt();
      const next = Number(store.get(key) || 1) + 1;
      store.set(key, String(next));
      return next;
    },
    pipeline() {
      const ops = [];
      const pipe = {
        get(k) {
          ops.push(['get', k]);
          return pipe;
        },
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
          await rtt();
          const results = [];
          for (const op of ops) {
            if (op[0] === 'get') {
              const v = store.has(op[1]) ? store.get(op[1]) : null;
              results.push([null, v]);
            } else if (op[0] === 'set') {
              if (op[3] !== 'NX' || !store.has(op[1])) store.set(op[1], String(op[2]));
              results.push([null, 'OK']);
            } else if (op[0] === 'incr') {
              const next = Number(store.get(op[1]) || 0) + 1;
              store.set(op[1], String(next));
              results.push([null, next]);
            } else if (op[0] === 'del') {
              for (const k of op[1]) store.delete(k);
              results.push([null, 1]);
            }
          }
          return results;
        },
      };
      return pipe;
    },
  };
}

function buildDataset() {
  const brands = [
    { id: 1, name: 'Hyundai', slug: 'hyundai', is_active: true },
    { id: 2, name: 'Maruti Suzuki', slug: 'maruti-suzuki', is_active: true },
    { id: 3, name: 'Toyota', slug: 'toyota', is_active: true },
    { id: 4, name: 'Mahindra', slug: 'mahindra', is_active: true },
    { id: 5, name: 'Tata', slug: 'tata', is_active: true },
  ];
  const categories = [
    { id: 1, name: 'SUV', slug: 'suv', is_active: true },
    { id: 2, name: 'Sedan', slug: 'sedan', is_active: true },
    { id: 3, name: 'Hatchback', slug: 'hatchback', is_active: true },
  ];
  const fuelTypes = [
    { id: 1, code: 'PETROL', name: 'Petrol' },
    { id: 2, code: 'DIESEL', name: 'Diesel' },
  ];
  const transmissionTypes = [
    { id: 1, code: 'AUTOMATIC', name: 'Automatic' },
    { id: 2, code: 'MANUAL', name: 'Manual' },
  ];

  const cars = Array.from({ length: 12 }, (_, idx) => {
    const id = idx + 1;
    const isDiscounted = idx % 3 === 0;
    const originalPrice = 850000 + idx * 175000;
    const discountAmount = isDiscounted ? 45000 : 0;
    return {
      id,
      slug: `2023-showroom-vehicle-model-${id}`,
      name: `2023 ${brands[idx % brands.length].name} Pre-Owned Certified Model ${id} SX(O) Panoramic Sunroof Edition`,
      brand_id: brands[idx % brands.length].id,
      brand_name: brands[idx % brands.length].name,
      brand_slug: brands[idx % brands.length].slug,
      category_id: categories[idx % categories.length].id,
      category_name: categories[idx % categories.length].name,
      category_slug: categories[idx % categories.length].slug,
      model: `Model ${id}`,
      variant: 'SX(O) Dual Tone',
      manufacturing_year: 2023,
      registration_year: 2023,
      kilometers_driven: 14000 + idx * 2500,
      ownership_count: 1,
      fuel_type_id: fuelTypes[idx % 2].id,
      fuel_type_code: fuelTypes[idx % 2].code,
      fuel_type_name: fuelTypes[idx % 2].name,
      transmission_type_id: transmissionTypes[idx % 2].id,
      transmission_type_code: transmissionTypes[idx % 2].code,
      transmission_type_name: transmissionTypes[idx % 2].name,
      color: 'Pearl White',
      city: 'Bhubaneswar',
      state: 'Odisha',
      selling_price: String(originalPrice - discountAmount),
      original_price: isDiscounted ? String(originalPrice) : null,
      discount_amount: discountAmount ? String(discountAmount) : null,
      discount_percent: isDiscounted ? 5 : null,
      publication_status: 'PUBLISHED',
      availability_status: 'AVAILABLE',
      is_featured: idx < 4,
      description: '200-point inspected certified single owner Odisha vehicle with full service history and Ceramic Car Spa finish.',
      primary_image_url: `https://res.cloudinary.com/demo/image/upload/v1700000000/autoza/cars/car-${id}.webp`,
      published_at: new Date(Date.UTC(2026, 11, 20 - idx)).toISOString(),
      sold_at: null,
      deleted_at: null,
      images: [
        {
          id: id * 10 + 1,
          image_url: `https://res.cloudinary.com/demo/image/upload/v1700000000/autoza/cars/car-${id}-1.webp`,
          width: 1200,
          height: 800,
          is_primary: true,
          display_order: 0,
        },
        {
          id: id * 10 + 2,
          image_url: `https://res.cloudinary.com/demo/image/upload/v1700000000/autoza/cars/car-${id}-2.webp`,
          width: 1200,
          height: 800,
          is_primary: false,
          display_order: 1,
        },
      ],
    };
  });

  return { brands, categories, fuelTypes, transmissionTypes, cars };
}

function httpRequest(agent, baseUrl, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const url = new URL(path, baseUrl);
    const req = http.request(
      url,
      {
        method: 'GET',
        agent,
        headers: {
          'Accept-Encoding': 'br, gzip',
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            wireBytes: buf.length,
            durationMs: performance.now() - start,
            bodyText: buf.toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const results = new Array(items.length);
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (true) {
        const cur = idx++;
        if (cur >= items.length) break;
        results[cur] = await worker(items[cur], cur);
      }
    })
  );
  return results;
}

async function main() {
  const dataset = buildDataset();
  const redis = createRealisticRedisMock();
  const cache = new CacheManager({ redis, readyCheck: () => true });

  let dbQueries = 0;
  async function simDb(result) {
    dbQueries += 1;
    if (TIDB_QUERY_MS > 0) await sleep(TIDB_QUERY_MS);
    return result;
  }

  const catalogRepo = {
    async findAllCategories() {
      return simDb(dataset.categories);
    },
    async findAllBrands(_db, { withCounts = false } = {}) {
      return simDb(
        dataset.brands.map((b) => ({
          ...b,
          available_count: withCounts ? dataset.cars.filter((c) => c.brand_id === b.id).length : undefined,
        }))
      );
    },
    async findAllFuelTypes() {
      return simDb(dataset.fuelTypes);
    },
    async findAllTransmissionTypes() {
      return simDb(dataset.transmissionTypes);
    },
  };

  const carsRepo = {
    async findPublicCars(_db, filters, { limit = 12, offset = 0, sort = 'newest' }) {
      let rows = [...dataset.cars];
      if (filters.discounted) rows = rows.filter((c) => Number(c.discount_amount || 0) > 0);
      if (sort === 'price_asc') rows.sort((a, b) => Number(a.selling_price) - Number(b.selling_price));
      const paged = rows.slice(offset, offset + limit);
      const needsCount = !(offset === 0 && paged.length < limit);
      if (needsCount) {
        await simDb(rows.length); // count query
      }
      await simDb(paged); // list query
      return { rows: paged, total: rows.length };
    },
    async findFeaturedCars(_db, limit) {
      return simDb(dataset.cars.filter((c) => c.is_featured).slice(0, limit));
    },
    async findPublicCarByIdOrSlug(_db, idOrSlug) {
      const car = await simDb(
        dataset.cars.find((c) => String(c.id) === String(idOrSlug) || c.slug === String(idOrSlug)) || null
      );
      if (!car) return null;
      return simDb(car); // simulates separate image lookup when sequential
    },
  };

  const catalogSvc = createCatalogService({ catalogRepo, cache });
  const carsSvc = createPublicCarsService({ carsRepo, cache });

  let extraHomeMounts = {};
  try {
    const homeModule = await import('../src/modules/home/home.service.js').catch(() => null);
    const homeRouterMod = await import('../src/modules/home/home.routes.js').catch(() => null);
    if (homeModule && homeRouterMod) {
      const homeSvc = homeModule.createHomeService({ catalogRepo, carsRepo, cache });
      extraHomeMounts = { homeRouter: homeRouterMod.createHomeRouter({ homeSvc }) };
    }
  } catch {
    // Before optimization, home module does not exist
  }

  const app = createApp({
    catalogRouter: createCatalogRouter({ catalogSvc }),
    publicCarsRouter: createPublicCarsRouter({ carsSvc }),
    ...extraHomeMounts,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const agent = new http.Agent({ keepAlive: true, maxSockets: 32 });

  const startCpu = process.cpuUsage();
  const memBefore = process.memoryUsage().rss;

  let reqSeq = 0;
  const ips = Array.from({ length: 12 }, (_, idx) => `203.0.113.${idx + 10}`);

  const sendWithSimulatedClient = (path, headers = {}) => {
    const clientIp = ips[reqSeq++ % ips.length];
    return httpRequest(agent, baseUrl, path, {
      'X-Forwarded-For': clientIp,
      ...headers,
    });
  };

  // 1. Homepage 5-request cold + warm sequence (15 visits, 5 concurrent users)
  dbQueries = 0;
  redis.resetOpCount();
  const tHomeStart = performance.now();
  const homeVisits = await runPool(Array.from({ length: 15 }), 5, async () => {
    const tVisit = performance.now();
    const responses = await Promise.all([
      sendWithSimulatedClient('/api/v1/filters/metadata'),
      sendWithSimulatedClient('/api/v1/brands?with_counts=true'),
      sendWithSimulatedClient('/api/v1/cars/featured?limit=8'),
      sendWithSimulatedClient('/api/v1/cars?sort=newest&limit=8'),
      sendWithSimulatedClient('/api/v1/cars?discounted=true&limit=8'),
    ]);
    return {
      visitMs: performance.now() - tVisit,
      bytes: responses.reduce((sum, r) => sum + r.wireBytes, 0),
      errors: responses.filter((r) => r.status >= 400).length,
      encoding: responses[3].headers['content-encoding'] || 'identity',
    };
  });
  const homeTotalMs = performance.now() - tHomeStart;
  const homeStats = {
    requests: 75,
    visits: 15,
    latency: summarizeLatencies(homeVisits.map((v) => v.visitMs)),
    rps: Number((75 / (homeTotalMs / 1000)).toFixed(2)),
    avgBytesPerVisit: Math.round(homeVisits.reduce((s, v) => s + v.bytes, 0) / homeVisits.length),
    contentEncoding: homeVisits[0].encoding,
    dbQueries,
    redisOps: redis.getOpCount(),
    errors: homeVisits.reduce((s, v) => s + v.errors, 0),
  };

  // Optional consolidated /api/v1/home benchmark if mounted (isolated fresh cache instance)
  let consolidatedHomeStats = null;
  if (extraHomeMounts.homeRouter) {
    dbQueries = 0;
    redis.resetOpCount();
    const tChStart = performance.now();
    const visits = await runPool(Array.from({ length: 15 }), 5, () =>
      sendWithSimulatedClient('/api/v1/home')
    );
    const tChMs = performance.now() - tChStart;
    consolidatedHomeStats = {
      requests: visits.length,
      latency: summarizeLatencies(visits.map((v) => v.durationMs)),
      rps: Number((visits.length / (tChMs / 1000)).toFixed(2)),
      avgBytesPerVisit: Math.round(visits.reduce((s, v) => s + v.wireBytes, 0) / visits.length),
      contentEncoding: visits[0].headers['content-encoding'] || 'identity',
      dbQueries,
      redisOps: redis.getOpCount(),
      errors: visits.filter((r) => r.status >= 400).length,
    };
  }

  // Uncompressed vs compressed payload measurement on /api/v1/cars?limit=8
  const plainCarListRes = await sendWithSimulatedClient('/api/v1/cars?limit=8', {
    'Accept-Encoding': 'identity',
  });

  // 2. Warm throughput benchmark (120 requests concurrency 20 to GET /api/v1/cars?limit=8)
  await sendWithSimulatedClient('/api/v1/cars?limit=8'); // prime cache
  dbQueries = 0;
  redis.resetOpCount();
  const tWarmStart = performance.now();
  const warmResponses = await runPool(Array.from({ length: 120 }), 20, () =>
    sendWithSimulatedClient('/api/v1/cars?limit=8')
  );
  const warmTotalMs = performance.now() - tWarmStart;
  const warmStats = {
    requests: warmResponses.length,
    latency: summarizeLatencies(warmResponses.map((r) => r.durationMs)),
    rps: Number((warmResponses.length / (warmTotalMs / 1000)).toFixed(2)),
    uncompressedBytes: plainCarListRes.wireBytes,
    avgWireBytes: Math.round(warmResponses.reduce((s, r) => s + r.wireBytes, 0) / warmResponses.length),
    contentEncoding: warmResponses[0].headers['content-encoding'] || 'identity',
    etagSample: warmResponses[0].headers.etag || null,
    cacheControl: warmResponses[0].headers['cache-control'] || null,
    dbQueries,
    redisOps: redis.getOpCount(),
    cacheHitRatio: cache.getHitRatio(),
    errors: warmResponses.filter((r) => r.status >= 400).length,
  };

  // 3. ETag 304 Conditional Revalidation (40 repeat GETs with If-None-Match)
  const initialEtag = warmStats.etagSample;
  const condResponses = await runPool(Array.from({ length: 40 }), 10, () =>
    sendWithSimulatedClient(
      '/api/v1/cars?limit=8',
      initialEtag ? { 'If-None-Match': initialEtag } : {}
    )
  );
  const condStats = {
    requests: condResponses.length,
    status304Count: condResponses.filter((r) => r.status === 304).length,
    status200Count: condResponses.filter((r) => r.status === 200).length,
    avgWireBytes: Math.round(condResponses.reduce((s, r) => s + r.wireBytes, 0) / condResponses.length),
    latency: summarizeLatencies(condResponses.map((r) => r.durationMs)),
  };

  // 4. Service parallelization micro-benchmark (audit listLogs + 6-file media upload)
  const fakeAuditRepo = {
    async countAuditLogSummary() {
      await sleep(TIDB_QUERY_MS);
      return { totalAudit: 40, warningAudit: 6 };
    },
    async findAuditLogs() {
      await sleep(TIDB_QUERY_MS);
      return { rows: [], total: 0 };
    },
  };
  const auditSvc = createAuditService({ auditRepo: fakeAuditRepo });
  const tAuditStart = performance.now();
  await auditSvc.listLogs({ page: 1, limit: 25, source: 'audit' });
  const auditMs = Number((performance.now() - tAuditStart).toFixed(2));

  const fakeMediaDb = {
    transaction: async (fn) =>
      fn(
        Object.assign(() => ({ where: () => ({ update: async () => 1 }) }), {
          where: () => ({ update: async () => 1 }),
        })
      ),
  };
  const mediaSvc = createMediaService({
    db: fakeMediaDb,
    carsRepo: {
      async findAdminCarById() {
        return { id: 1, slug: 'c1', deleted_at: null };
      },
      async findByIdForUpdate() {
        return { id: 1, slug: 'c1', deleted_at: null };
      },
    },
    mediaRepo: {
      async countImagesByCarId() {
        return 0;
      },
      async hasPrimaryImage() {
        return false;
      },
      async insertCarImages(_trx, rows) {
        return rows.map((r, i) => ({ id: i + 1, ...r, created_at: new Date().toISOString() }));
      },
    },
    storage: {
      async uploadImage() {
        await sleep(CLOUDINARY_UPLOAD_MS);
        return {
          provider: 'cloudinary',
          publicId: `p-${Math.random()}`,
          url: 'https://res.cloudinary.com/demo/image/upload/x.webp',
          width: 1200,
          height: 800,
          fileSizeBytes: 120000,
          mimeType: 'image/webp',
        };
      },
      async deleteImage() {},
    },
    auditSvc: { async record() {} },
    cache: { async invalidateCarMutation() {} },
  });

  const tUploadStart = performance.now();
  await mediaSvc.uploadCarImages({
    carId: 1,
    files: Array.from({ length: 6 }, () => ({ buffer: Buffer.from('img') })),
    adminId: 1,
  });
  const upload6Ms = Number((performance.now() - tUploadStart).toFixed(2));

  const cpuDiff = process.cpuUsage(startCpu);
  const memAfter = process.memoryUsage().rss;

  agent.destroy();
  await new Promise((resolve) => server.close(resolve));

  console.log(
    JSON.stringify(
      {
        simulatedRtts: { redisMs: REDIS_RTT_MS, dbMs: TIDB_QUERY_MS, uploadMs: CLOUDINARY_UPLOAD_MS },
        homepage5ApiBurst: homeStats,
        consolidatedHomeEndpoint: consolidatedHomeStats,
        warmListingThroughput: warmStats,
        conditionalEtag304: condStats,
        serviceParallelism: {
          auditListMs: auditMs,
          upload6ImagesMs: upload6Ms,
        },
        processStats: {
          cpuUserMs: Number((cpuDiff.user / 1000).toFixed(2)),
          cpuSystemMs: Number((cpuDiff.system / 1000).toFixed(2)),
          rssAfterMb: Number((memAfter / (1024 * 1024)).toFixed(2)),
          rssDeltaMb: Number(((memAfter - memBefore) / (1024 * 1024)).toFixed(2)),
        },
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
