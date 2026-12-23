import { db as defaultDb } from '../config/database.js';
import { logger as defaultLogger } from '../config/logger.js';
import { authRepository as defaultAuthRepository } from '../modules/auth/auth.repository.js';
import { carsRepository as defaultCarsRepository } from '../modules/cars/cars.repository.js';
import { catalogRepository as defaultCatalogRepository } from '../modules/catalog/catalog.repository.js';
import { BloomFilter } from './bloomFilter.js';
import { canonicalCarIdentifier } from './cacheKeys.js';

function brandSlugKey(slug) {
  return `brand:${String(slug || '').trim().toLowerCase()}`;
}

function brandIdKey(id) {
  return `brand_id:${Number(id)}`;
}

function categorySlugKey(slug) {
  return `category:${String(slug || '').trim().toLowerCase()}`;
}

function categoryIdKey(id) {
  return `category_id:${Number(id)}`;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/**
 * In-memory Bloom Filter registry protecting TiDB Cloud and Upstash Redis
 * from cache penetration (nonexistent car IDs/slugs, invalid catalog filters, unknown emails).
 */
export function createBloomRegistry({
  db = defaultDb,
  carsRepo = defaultCarsRepository,
  catalogRepo = defaultCatalogRepository,
  authRepo = defaultAuthRepository,
  logger = defaultLogger,
} = {}) {
  const publishedCars = new BloomFilter({ expectedItems: 4096, falsePositiveRate: 0.005 });
  const catalogFilters = new BloomFilter({ expectedItems: 512, falsePositiveRate: 0.005 });
  const adminEmails = new BloomFilter({ expectedItems: 256, falsePositiveRate: 0.005 });

  const metrics = {
    carRejects: 0,
    filterRejects: 0,
    loginDbSkips: 0,
    rebuildCount: 0,
    lastSyncedAt: null,
  };

  let lastCarsNs = null;
  let carRebuildInFlight = null;
  let bootSyncAttempted = false;
  let lastRetryAt = 0;
  let retrySyncInFlight = null;

  function maybeScheduleColdStartRetry(executor = db) {
    if (!bootSyncAttempted) return;
    if (publishedCars.ready && catalogFilters.ready && adminEmails.ready) return;
    const now = Date.now();
    if (retrySyncInFlight || now - lastRetryAt < 60_000) return;

    lastRetryAt = now;
    retrySyncInFlight = (async () => {
      try {
        if (!publishedCars.ready) await registry.rebuildPublishedCars(executor);
        if (!catalogFilters.ready) await registry.rebuildCatalogFilters(executor);
        if (!adminEmails.ready) await registry.rebuildAdmins(executor);
      } finally {
        retrySyncInFlight = null;
      }
    })();
  }

  const registry = {
    filters: {
      publishedCars,
      catalogFilters,
      adminEmails,
    },

    async rebuildPublishedCars(executor = db, { carsNs = null } = {}) {
      if (carRebuildInFlight) return carRebuildInFlight;

      carRebuildInFlight = (async () => {
        try {
          if (typeof carsRepo.findPublishedCarIdentifiers !== 'function') return;
          const rows = await carsRepo.findPublishedCarIdentifiers(executor);
          const keys = [];
          for (const row of rows || []) {
            if (row.id !== undefined && row.id !== null) {
              keys.push(canonicalCarIdentifier(row.id));
            }
            if (row.slug) {
              keys.push(canonicalCarIdentifier(row.slug));
            }
          }
          publishedCars.replaceAll(keys);
          if (carsNs !== null && carsNs !== undefined) {
            lastCarsNs = carsNs;
          }
          metrics.rebuildCount += 1;
          metrics.lastSyncedAt = new Date().toISOString();
        } catch (err) {
          logger.warn({ err: err.message }, 'Published car Bloom filter sync skipped');
        } finally {
          carRebuildInFlight = null;
        }
      })();

      return carRebuildInFlight;
    },

    async rebuildCatalogFilters(executor = db) {
      try {
        if (
          typeof catalogRepo.findAllBrands !== 'function' ||
          typeof catalogRepo.findAllCategories !== 'function'
        ) {
          return;
        }
        const [brands, categories] = await Promise.all([
          catalogRepo.findAllBrands(executor, { activeOnly: true, withCounts: false }),
          catalogRepo.findAllCategories(executor, { activeOnly: true }),
        ]);

        const keys = [];
        for (const b of brands || []) {
          if (b.slug) keys.push(brandSlugKey(b.slug));
          if (b.id !== undefined && b.id !== null) keys.push(brandIdKey(b.id));
        }
        for (const c of categories || []) {
          if (c.slug) keys.push(categorySlugKey(c.slug));
          if (c.id !== undefined && c.id !== null) keys.push(categoryIdKey(c.id));
        }
        catalogFilters.replaceAll(keys);
      } catch (err) {
        logger.warn({ err: err.message }, 'Catalog Bloom filter sync skipped');
      }
    },

    async rebuildAdmins(executor = db) {
      try {
        if (typeof authRepo.findActiveAdminEmails !== 'function') return;
        const rows = await authRepo.findActiveAdminEmails(executor);
        const keys = (rows || []).map((r) => normalizeEmail(r.email)).filter(Boolean);
        adminEmails.replaceAll(keys);
      } catch (err) {
        logger.warn({ err: err.message }, 'Admin email Bloom filter sync skipped');
      }
    },

    async syncAll(executor = db) {
      bootSyncAttempted = true;
      lastRetryAt = Date.now();
      await Promise.allSettled([
        this.rebuildPublishedCars(executor),
        this.rebuildCatalogFilters(executor),
        this.rebuildAdmins(executor),
      ]);
    },

    ensureCarsNamespaceFresh(carsNs) {
      if (!publishedCars.ready) {
        maybeScheduleColdStartRetry(db);
        return;
      }
      if (carsNs === null || carsNs === undefined) return;
      if (lastCarsNs === null) {
        lastCarsNs = carsNs;
        return;
      }
      if (carsNs !== lastCarsNs && !carRebuildInFlight) {
        this.rebuildPublishedCars(db, { carsNs }).catch(() => {});
      }
    },

    registerCar({ id, slug = null } = {}) {
      if (!publishedCars.ready) return;
      if (id !== undefined && id !== null) {
        publishedCars.add(canonicalCarIdentifier(id));
      }
      if (slug) {
        publishedCars.add(canonicalCarIdentifier(slug));
      }
    },

    registerAdminEmail(email) {
      if (!adminEmails.ready) return;
      const normalized = normalizeEmail(email);
      if (normalized) adminEmails.add(normalized);
    },

    mightContainCar(idOrSlug) {
      if (!publishedCars.ready) {
        maybeScheduleColdStartRetry(db);
        return true;
      }
      const normalized = canonicalCarIdentifier(idOrSlug);
      if (!normalized) return false;
      const ok = publishedCars.mightContain(normalized);
      if (!ok) {
        metrics.carRejects += 1;
      }
      return ok;
    },

    mightContainBrand({ brandSlug = null, brandId = undefined } = {}) {
      if (!catalogFilters.ready) return true;
      if (brandSlug) {
        const ok = catalogFilters.mightContain(brandSlugKey(brandSlug));
        if (!ok) {
          metrics.filterRejects += 1;
          return false;
        }
      }
      if (brandId !== undefined) {
        const ok = catalogFilters.mightContain(brandIdKey(brandId));
        if (!ok) {
          metrics.filterRejects += 1;
          return false;
        }
      }
      return true;
    },

    mightContainCategory({ categorySlug = null, categoryId = undefined } = {}) {
      if (!catalogFilters.ready) return true;
      if (categorySlug) {
        const ok = catalogFilters.mightContain(categorySlugKey(categorySlug));
        if (!ok) {
          metrics.filterRejects += 1;
          return false;
        }
      }
      if (categoryId !== undefined) {
        const ok = catalogFilters.mightContain(categoryIdKey(categoryId));
        if (!ok) {
          metrics.filterRejects += 1;
          return false;
        }
      }
      return true;
    },

    mightContainAdminEmail(email) {
      if (!adminEmails.ready) {
        maybeScheduleColdStartRetry(db);
        return true;
      }
      const normalized = normalizeEmail(email);
      if (!normalized) return false;
      const ok = adminEmails.mightContain(normalized);
      if (!ok) {
        metrics.loginDbSkips += 1;
      }
      return ok;
    },

    getMetrics() {
      return {
        ...metrics,
        lastCarsNs,
        publishedCars: publishedCars.getStats(),
        catalogFilters: catalogFilters.getStats(),
        adminEmails: adminEmails.getStats(),
      };
    },
  };

  return registry;
}

export const bloomRegistry = createBloomRegistry();
