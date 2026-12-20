import { describe, expect, it, vi } from 'vitest';
import { CACHE_NAMESPACES, cacheKeys } from '../../src/cache/cacheKeys.js';
import { CacheManager } from '../../src/cache/cacheManager.js';

function createFakeRedis() {
  const store = new Map();
  const pipelineOps = [];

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
            pipelineOps.push([op, arg]);
            if (op === 'incr') {
              const next = Number(store.get(arg) || 1) + 1;
              store.set(arg, String(next));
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

describe('CacheManager (Milestone 3)', () => {
  it('computes order-independent canonical parameter hashes', () => {
    const h1 = CacheManager.hashParams({ fuel: 'petrol', min_price: 500000, ignored: '' });
    const h2 = CacheManager.hashParams({ min_price: 500000, fuel: 'petrol', empty: undefined });
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(24);
  });

  it('handles MISS -> HIT and coalesces concurrent cold misses (stampede protection)', async () => {
    const redis = createFakeRedis();
    const cache = new CacheManager({ redis, readyCheck: () => true });

    let dbCalls = 0;
    const fetcher = async () => {
      dbCalls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return { cars: [{ id: 1 }] };
    };

    const results = await Promise.all(
      Array.from({ length: 8 }, () => cache.getOrSet('autoza:v1:cars:featured:v1:8', 600, fetcher))
    );

    expect(dbCalls).toBe(1);
    expect(results.filter((r) => r.cacheStatus === 'MISS')).toHaveLength(1);
    expect(results.filter((r) => r.cacheStatus === 'COALESCED')).toHaveLength(7);

    // Wait a tick for async SETEX then verify HIT
    await new Promise((r) => setTimeout(r, 10));
    const hitRes = await cache.getOrSet('autoza:v1:cars:featured:v1:8', 600, fetcher);
    expect(hitRes.cacheStatus).toBe('HIT');
    expect(dbCalls).toBe(1);
    expect(cache.getMetrics()).toMatchObject({ hits: 1, misses: 8, coalesced: 7 });
    expect(cache.getHitRatio()).toBe(Number((1 / 9).toFixed(4)));
  });

  it('invalidates car namespaces and detail keys post-commit', async () => {
    const redis = createFakeRedis();
    redis.store.set(CACHE_NAMESPACES.CARS, '1');
    redis.store.set(CACHE_NAMESPACES.ADMIN_DASH, '1');
    redis.store.set(cacheKeys.carDetail(42), '{"id":42}');
    redis.store.set(cacheKeys.carDetail('2022-hyundai-creta'), '{"id":42}');

    const cache = new CacheManager({ redis, readyCheck: () => true });
    await cache.invalidateCarMutation({ carId: 42, slug: '2022-hyundai-creta' });

    expect(await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS)).toBe(2);
    expect(await cache.getNamespaceVersion(CACHE_NAMESPACES.ADMIN_DASH)).toBe(2);
    expect(redis.store.has(cacheKeys.carDetail(42))).toBe(false);
    expect(redis.store.has(cacheKeys.carDetail('2022-hyundai-creta'))).toBe(false);
  });

  it('falls back cleanly to TiDB fetcher when Redis is down or throws', async () => {
    const brokenRedis = {
      get: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')),
    };
    const cache = new CacheManager({
      redis: brokenRedis,
      readyCheck: () => true,
      logger: { warn: vi.fn(), error: vi.fn() },
    });

    const res = await cache.getOrSet('autoza:v1:cars:list:v1:abc', 300, async () => [{ id: 9 }]);
    expect(res.cacheStatus).toBe('BYPASS');
    expect(res.value).toEqual([{ id: 9 }]);
    expect(cache.getMetrics().errors).toBe(1);
  });

  it('canonicalizes carDetail cache keys across zero-padded IDs & mixed-case slugs and bumps unset Redis namespaces 1 -> 2', async () => {
    expect(cacheKeys.carDetail('0101', 2)).toBe('autoza:v1:cars:detail:v2:101');
    expect(cacheKeys.carDetail(101, 2)).toBe('autoza:v1:cars:detail:v2:101');
    expect(cacheKeys.carDetail('2022-HYUNDAI-Creta-SX', 2)).toBe(
      'autoza:v1:cars:detail:v2:2022-hyundai-creta-sx'
    );

    // Real ioredis behavior when namespace starts empty (unset): SET NX '1' + INCR yields '2' (never '1')
    const emptyStore = new Map();
    const realStyleRedis = {
      async get(k) {
        return emptyStore.has(k) ? emptyStore.get(k) : null;
      },
      async set(k, v) {
        emptyStore.set(k, v);
        return 'OK';
      },
      pipeline() {
        const ops = [];
        const p = {
          set(k, v, mode) {
            ops.push(['set', k, v, mode]);
            return p;
          },
          incr(k) {
            ops.push(['incr', k]);
            return p;
          },
          del(...ks) {
            ops.push(['del', ks]);
            return p;
          },
          async exec() {
            for (const op of ops) {
              if (op[0] === 'set') {
                if (op[3] !== 'NX' || !emptyStore.has(op[1])) emptyStore.set(op[1], String(op[2]));
              } else if (op[0] === 'incr') {
                emptyStore.set(op[1], String(Number(emptyStore.get(op[1]) || 0) + 1));
              } else if (op[0] === 'del') {
                for (const k of op[1]) emptyStore.delete(k);
              }
            }
            return [];
          },
        };
        return p;
      },
    };

    const cache = new CacheManager({ redis: realStyleRedis, readyCheck: () => true });
    expect(await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS)).toBe(1);
    await cache.invalidateCarMutation({ carId: 101, slug: '2022-hyundai-creta-sx' });
    expect(await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS)).toBe(2);
  });
});
