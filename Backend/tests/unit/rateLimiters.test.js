import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createMemoryTokenBucketStore,
  createTokenBucketLimiter,
  publicApiLimiter,
} from '../../src/middlewares/rateLimiters.js';
import { clearRuntimeLogs, getRuntimeLogs } from '../../src/modules/audit/runtimeLogBuffer.js';

describe('Token Bucket Rate Limiter Security & Algorithms', () => {
  beforeEach(() => {
    clearRuntimeLogs();
  });

  it('enforces burst capacity, smooth fractional refill, Retry-After header, and zero boundary double-bursts', async () => {
    let clockMs = 1_000_000;

    const app = express();
    app.use(
      '/public',
      createTokenBucketLimiter({
        prefix: 'test_public',
        capacity: 5,
        refillPerSec: 0.5, // 1 token every 2000ms
        message: 'Rate limit exceeded',
        enabled: true,
        now: () => clockMs,
        redisClient: null,
      })
    );
    app.get('/public/cars', (_req, res) => res.json({ ok: true }));

    // Consume all 5 burst tokens smoothly at t=0
    for (let i = 0; i < 5; i += 1) {
      const okRes = await request(app).get('/public/cars');
      expect(okRes.status).toBe(200);
      expect(okRes.headers['ratelimit-limit']).toBe('5');
      expect(okRes.headers['ratelimit-remaining']).toBe(String(4 - i));
    }

    // 6th request at t=0 -> 429 RATE_LIMIT_EXCEEDED + warning log captured
    const blocked = await request(app).get('/public/cars');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(blocked.headers['retry-after']).toBe('2');
    expect(getRuntimeLogs().some((entry) => entry.action === 'RATE_LIMIT_EXCEEDED')).toBe(true);

    // Advance 1000ms -> only 0.5 token refilled -> still blocked (prevents fixed-window boundary burst)
    clockMs += 1000;
    const stillBlocked = await request(app).get('/public/cars');
    expect(stillBlocked.status).toBe(429);
    expect(stillBlocked.headers['retry-after']).toBe('1');

    // Advance another 1000ms (total 2000ms) -> 1 token available -> exactly 1 request allowed, next blocked
    clockMs += 1000;
    const refilledOne = await request(app).get('/public/cars');
    expect(refilledOne.status).toBe(200);

    const immediatelyBlockedAgain = await request(app).get('/public/cars');
    expect(immediatelyBlockedAgain.status).toBe(429);
  });

  it('uses atomic Redis Lua script when available and falls back gracefully on Redis error', async () => {
    let clockMs = 5_000_000;
    let redisOnline = true;
    const luaEvalMock = vi.fn(async () => {
      if (!redisOnline) throw new Error('Redis connection lost');
      return [1, 2, 0];
    });

    const app = express();
    app.use(
      createTokenBucketLimiter({
        prefix: 'redis_tb',
        capacity: 3,
        refillPerSec: 1,
        message: 'Too fast',
        enabled: true,
        now: () => clockMs,
        redisClient: { eval: luaEvalMock },
        readyCheck: () => true,
      })
    );
    app.get('/ping', (_req, res) => res.json({ ok: true }));

    const r1 = await request(app).get('/ping');
    expect(r1.status).toBe(200);
    expect(r1.headers['ratelimit-remaining']).toBe('2');
    expect(luaEvalMock).toHaveBeenCalledTimes(1);

    // Simulate Redis throwing during eval -> seamless fallback to in-memory token bucket
    redisOnline = false;
    const r2 = await request(app).get('/ping');
    expect(r2.status).toBe(200);
    expect(r2.headers['ratelimit-remaining']).toBe('2');
  });

  it('bounds in-memory token bucket map size to prevent OOM under distributed IP floods', () => {
    const store = createMemoryTokenBucketStore({ maxBuckets: 3 });

    store.consume('198.51.100.1', { capacity: 10, refillPerMs: 0.001, nowMs: 1000 });
    store.consume('198.51.100.2', { capacity: 10, refillPerMs: 0.001, nowMs: 1000 });
    store.consume('198.51.100.3', { capacity: 10, refillPerMs: 0.001, nowMs: 1000 });
    expect(store.size()).toBe(3);

    // Adding a 4th distinct IP evicts the oldest LRU IP cleanly
    store.consume('198.51.100.4', { capacity: 10, refillPerMs: 0.001, nowMs: 1000 });
    expect(store.size()).toBe(3);
  });

  it('isolates minimal publicApiLimiter away from /admin routes while honoring test opt-out', async () => {
    const reqAdmin = { path: '/admin/cars', ip: '127.0.0.1', headers: {} };
    const nextMock = vi.fn();
    await publicApiLimiter(reqAdmin, {}, nextMock);
    expect(nextMock).toHaveBeenCalledTimes(1);
  });
});
