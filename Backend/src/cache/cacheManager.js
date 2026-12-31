import crypto from 'node:crypto';
import { logger as defaultLogger } from '../config/logger.js';
import { getRedisClient, isRedisReady } from '../config/redis.js';
import { CACHE_NAMESPACES, cacheKeys } from './cacheKeys.js';

const SWR_ENVELOPE_TAG = 1;

export class CacheManager {
  constructor({
    redis = getRedisClient(),
    logger = defaultLogger,
    readyCheck = isRedisReady,
    l1MaxEntries = 500,
    l1FreshMs = 30_000,
    l1NamespaceTtlMs = 5_000,
  } = {}) {
    this.redis = redis;
    this.logger = logger;
    this.readyCheck = readyCheck;
    this.l1MaxEntries = l1MaxEntries;
    this.l1FreshMs = l1FreshMs;
    this.l1NamespaceTtlMs = l1NamespaceTtlMs;

    this.inFlight = new Map();
    this.nsInFlight = new Map();
    this.revalidating = new Map();
    this.l1Store = new Map();
    this.nsCache = new Map();

    this.metrics = {
      hits: 0,
      l1Hits: 0,
      l2Hits: 0,
      swrStaleHits: 0,
      misses: 0,
      coalesced: 0,
      errors: 0,
    };
  }

  static hashParams(paramsObj = {}) {
    const normalized = Object.keys(paramsObj)
      .sort()
      .reduce((acc, key) => {
        const val = paramsObj[key];
        if (val !== undefined && val !== null && val !== '') {
          acc[key] = val;
        }
        return acc;
      }, {});

    return crypto.createHash('sha256').update(JSON.stringify(normalized)).digest('hex').slice(0, 24);
  }

  #isAvailable() {
    return Boolean(this.redis && this.readyCheck());
  }

  #isAdminKey(key) {
    return String(key || '').startsWith('autoza:v1:admin:');
  }

  #touchL1(key, entry) {
    if (this.l1MaxEntries <= 0) return;
    if (this.l1Store.has(key)) {
      this.l1Store.delete(key);
    } else if (this.l1Store.size >= this.l1MaxEntries) {
      const oldestKey = this.l1Store.keys().next().value;
      if (oldestKey !== undefined) {
        this.l1Store.delete(oldestKey);
      }
    }
    this.l1Store.set(key, entry);
  }

  #setL1(key, value, ttlSeconds, staleTtlSeconds, freshUntilMsOverride = null) {
    if (this.l1MaxEntries <= 0) return;
    const now = Date.now();
    const maxL1Fresh = Math.min(ttlSeconds * 1000, this.l1FreshMs);
    const freshUntilMs =
      freshUntilMsOverride !== null ? Math.min(freshUntilMsOverride, now + maxL1Fresh) : now + maxL1Fresh;
    const staleUntilMs = freshUntilMs + staleTtlSeconds * 1000;
    this.#touchL1(key, { value, freshUntilMs, staleUntilMs });
  }

  #clearL1ByPrefix(prefixes) {
    for (const k of this.l1Store.keys()) {
      if (prefixes.some((p) => k.startsWith(p))) {
        this.l1Store.delete(k);
      }
    }
  }

  #decodeRedisPayload(raw) {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.__swr === SWR_ENVELOPE_TAG && 'v' in parsed) {
      return { value: parsed.v, freshUntilMs: Number(parsed.exp || 0) };
    }
    return { value: parsed, freshUntilMs: null };
  }

  #writeRedisSwr(key, value, ttlSeconds, staleTtlSeconds) {
    if (!this.#isAvailable() || value === undefined || value === null) return;
    const freshUntilMs = Date.now() + ttlSeconds * 1000;
    const physicalTtl = Math.max(1, Math.ceil(ttlSeconds + staleTtlSeconds));
    const encoded = JSON.stringify({ __swr: SWR_ENVELOPE_TAG, v: value, exp: freshUntilMs });

    this.redis
      .set(key, encoded, 'EX', physicalTtl)
      .catch((err) => {
        this.metrics.errors += 1;
        this.logger.warn({ err: err.message, key }, 'Redis SETEX failed');
      });
  }

  #revalidateInBackground(key, ttlSeconds, staleTtlSeconds, fetcher) {
    if (this.revalidating.has(key)) return;
    const task = (async () => {
      try {
        const fresh = await fetcher();
        if (fresh !== undefined && fresh !== null) {
          this.#setL1(key, fresh, ttlSeconds, staleTtlSeconds);
          this.#writeRedisSwr(key, fresh, ttlSeconds, staleTtlSeconds);
        }
      } catch (err) {
        this.metrics.errors += 1;
        this.logger.warn({ err: err.message, key }, 'SWR background revalidation failed; keeping stale entry');
      } finally {
        this.revalidating.delete(key);
      }
    })();
    this.revalidating.set(key, task);
  }

  async getNamespaceVersion(nsKey) {
    if (!this.#isAvailable()) return null;

    const now = Date.now();
    const cachedNs = this.nsCache.get(nsKey);
    if (cachedNs && now <= cachedNs.expiresAt) {
      return cachedNs.version;
    }

    if (this.nsInFlight.has(nsKey)) {
      return this.nsInFlight.get(nsKey);
    }

    const nsPromise = (async () => {
      try {
        const val = await this.redis.get(nsKey);
        const version = val ? Number(val) : 1;
        if (this.l1NamespaceTtlMs > 0) {
          this.nsCache.set(nsKey, { version, expiresAt: Date.now() + this.l1NamespaceTtlMs });
        }
        return version;
      } catch (err) {
        this.metrics.errors += 1;
        this.logger.warn({ err: err.message, nsKey }, 'Redis namespace read failed; bypassing cache');
        return null;
      } finally {
        this.nsInFlight.delete(nsKey);
      }
    })();

    this.nsInFlight.set(nsKey, nsPromise);
    return nsPromise;
  }

  async getOrSet(key, ttlSeconds, fetcher, options = {}) {
    if (!key || !this.#isAvailable()) {
      const value = await fetcher();
      return { value, cacheStatus: 'BYPASS' };
    }

    const defaultStale = this.#isAdminKey(key) ? 0 : Math.min(ttlSeconds, 300);
    const staleTtlSeconds =
      options.staleTtlSeconds !== undefined ? Math.max(0, Number(options.staleTtlSeconds)) : defaultStale;

    const now = Date.now();
    const l1 = this.l1Store.get(key);
    if (l1) {
      if (now <= l1.freshUntilMs) {
        this.#touchL1(key, l1);
        this.metrics.hits += 1;
        this.metrics.l1Hits += 1;
        return { value: l1.value, cacheStatus: 'HIT' };
      }
      if (staleTtlSeconds > 0 && now <= l1.staleUntilMs) {
        this.#touchL1(key, l1);
        this.metrics.hits += 1;
        this.metrics.l1Hits += 1;
        this.metrics.swrStaleHits += 1;
        this.#revalidateInBackground(key, ttlSeconds, staleTtlSeconds, fetcher);
        return { value: l1.value, cacheStatus: 'STALE' };
      }
      this.l1Store.delete(key);
    }

    try {
      const cached = await this.redis.get(key);
      if (cached !== null) {
        const decoded = this.#decodeRedisPayload(cached);
        this.metrics.hits += 1;
        this.metrics.l2Hits += 1;

        if (decoded.freshUntilMs && now > decoded.freshUntilMs && staleTtlSeconds > 0) {
          this.metrics.swrStaleHits += 1;
          this.#setL1(key, decoded.value, ttlSeconds, staleTtlSeconds, now + 5000);
          this.#revalidateInBackground(key, ttlSeconds, staleTtlSeconds, fetcher);
          return { value: decoded.value, cacheStatus: 'STALE' };
        }

        this.#setL1(key, decoded.value, ttlSeconds, staleTtlSeconds, decoded.freshUntilMs);
        return { value: decoded.value, cacheStatus: 'HIT' };
      }
    } catch (err) {
      this.metrics.errors += 1;
      this.logger.warn({ err: err.message, key }, 'Redis GET failed; falling back to TiDB');
      const value = await fetcher();
      return { value, cacheStatus: 'BYPASS' };
    }

    this.metrics.misses += 1;

    // Single-flight stampede prevention for concurrent cold misses on identical keys
    if (this.inFlight.has(key)) {
      this.metrics.coalesced += 1;
      const value = await this.inFlight.get(key);
      return { value, cacheStatus: 'COALESCED' };
    }

    const promise = (async () => {
      try {
        const fresh = await fetcher();
        if (fresh !== undefined && fresh !== null && this.#isAvailable()) {
          this.#setL1(key, fresh, ttlSeconds, staleTtlSeconds);
          this.#writeRedisSwr(key, fresh, ttlSeconds, staleTtlSeconds);
        }
        return fresh;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, promise);
    const value = await promise;
    return { value, cacheStatus: 'MISS' };
  }

  async getOrSetWithSWR(key, ttlSeconds, staleTtlSeconds, fetcher) {
    return this.getOrSet(key, ttlSeconds, fetcher, { staleTtlSeconds });
  }

  /**
   * Post-commit cache invalidation:
   * Immediately purges local L1 entries/namespaces, bumps versioned namespaces in Redis O(1),
   * and deletes direct detail keys for the mutated car.
   */
  async invalidateCarMutation({ carId, slug = null, previousSlug = null, includeCatalog = false } = {}) {
    this.nsCache.delete(CACHE_NAMESPACES.CARS);
    this.nsCache.delete(CACHE_NAMESPACES.ADMIN_DASH);
    const l1Prefixes = ['autoza:v1:cars:', 'autoza:v1:recs:', 'autoza:v1:seo:', 'autoza:v1:admin:', 'autoza:v1:home:', 'autoza:v1:catalog:brands_counts:'];
    if (includeCatalog) {
      this.nsCache.delete(CACHE_NAMESPACES.CATALOG);
      l1Prefixes.push('autoza:v1:catalog:');
    }
    this.#clearL1ByPrefix(l1Prefixes);

    if (!this.#isAvailable()) return;

    try {
      const pipeline = this.redis.pipeline();
      if (typeof pipeline.set === 'function') {
        pipeline.set(CACHE_NAMESPACES.CARS, '1', 'NX');
        pipeline.set(CACHE_NAMESPACES.ADMIN_DASH, '1', 'NX');
      }
      pipeline.incr(CACHE_NAMESPACES.CARS);
      pipeline.incr(CACHE_NAMESPACES.ADMIN_DASH);
      if (includeCatalog) {
        if (typeof pipeline.set === 'function') {
          pipeline.set(CACHE_NAMESPACES.CATALOG, '1', 'NX');
        }
        pipeline.incr(CACHE_NAMESPACES.CATALOG);
      }
      if (carId) {
        pipeline.del(cacheKeys.carDetail(carId));
      }
      if (slug) {
        pipeline.del(cacheKeys.carDetail(slug));
      }
      if (previousSlug && previousSlug !== slug) {
        pipeline.del(cacheKeys.carDetail(previousSlug));
      }
      await pipeline.exec();
    } catch (err) {
      this.metrics.errors += 1;
      this.logger.error({ err: err.message, carId, slug }, 'Post-commit Redis invalidation failed');
    }
  }

  async invalidateAdminDashboard() {
    this.nsCache.delete(CACHE_NAMESPACES.ADMIN_DASH);
    this.#clearL1ByPrefix(['autoza:v1:admin:']);

    if (!this.#isAvailable()) return;
    try {
      if (typeof this.redis.set === 'function') {
        await this.redis.set(CACHE_NAMESPACES.ADMIN_DASH, '1', 'NX');
      }
      await this.redis.incr(CACHE_NAMESPACES.ADMIN_DASH);
    } catch (err) {
      this.metrics.errors += 1;
      this.logger.warn({ err: err.message }, 'Admin dashboard cache invalidation failed');
    }
  }

  getHitRatio() {
    const total = this.metrics.hits + this.metrics.misses;
    return total === 0 ? 0 : Number((this.metrics.hits / total).toFixed(4));
  }

  getMetrics() {
    return {
      ...this.metrics,
      l1Size: this.l1Store.size,
      hitRatio: this.getHitRatio(),
    };
  }
}

export const cacheManager = new CacheManager();
