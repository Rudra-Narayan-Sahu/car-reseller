import crypto from 'node:crypto';
import { logger as defaultLogger } from '../config/logger.js';
import { getRedisClient, isRedisReady } from '../config/redis.js';
import { CACHE_NAMESPACES, cacheKeys } from './cacheKeys.js';

export class CacheManager {
  constructor({ redis = getRedisClient(), logger = defaultLogger, readyCheck = isRedisReady } = {}) {
    this.redis = redis;
    this.logger = logger;
    this.readyCheck = readyCheck;
    this.inFlight = new Map();
    this.metrics = {
      hits: 0,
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

  async getNamespaceVersion(nsKey) {
    if (!this.#isAvailable()) return null;

    try {
      const val = await this.redis.get(nsKey);
      return val ? Number(val) : 1;
    } catch (err) {
      this.metrics.errors += 1;
      this.logger.warn({ err: err.message, nsKey }, 'Redis namespace read failed; bypassing cache');
      return null;
    }
  }

  async getOrSet(key, ttlSeconds, fetcher) {
    if (!key || !this.#isAvailable()) {
      const value = await fetcher();
      return { value, cacheStatus: 'BYPASS' };
    }

    try {
      const cached = await this.redis.get(key);
      if (cached !== null) {
        this.metrics.hits += 1;
        return { value: JSON.parse(cached), cacheStatus: 'HIT' };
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
          this.redis
            .set(key, JSON.stringify(fresh), 'EX', ttlSeconds)
            .catch((err) => {
              this.metrics.errors += 1;
              this.logger.warn({ err: err.message, key }, 'Redis SETEX failed');
            });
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

  /**
   * Post-commit cache invalidation:
   * Bumps versioned namespaces in O(1) and deletes direct detail keys for the mutated car.
   */
  async invalidateCarMutation({ carId, slug = null, previousSlug = null, includeCatalog = false } = {}) {
    if (!this.#isAvailable()) return;

    try {
      const pipeline = this.redis.pipeline();
      if (typeof pipeline.set === 'function') {
        // Initialize missing namespace keys to 1 before INCR so version bumps 1 -> 2 on first mutation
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
      hitRatio: this.getHitRatio(),
    };
  }
}

export const cacheManager = new CacheManager();
