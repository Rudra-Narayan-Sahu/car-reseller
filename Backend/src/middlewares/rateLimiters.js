import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { getRedisClient, isRedisReady } from '../config/redis.js';
import { recordRuntimeLog } from '../modules/audit/runtimeLogBuffer.js';
import { sendError } from '../utils/response.js';

const TOKEN_BUCKET_LUA = `
local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local refillPerMs = tonumber(ARGV[2])
local nowMs = tonumber(ARGV[3])
local cost = tonumber(ARGV[4])
local ttlSec = tonumber(ARGV[5])

local data = redis.call('HMGET', key, 'tokens', 'ts')
local tokens = tonumber(data[1])
local lastTs = tonumber(data[2])

if tokens == nil or lastTs == nil then
  tokens = capacity
  lastTs = nowMs
else
  local elapsed = math.max(0, nowMs - lastTs)
  tokens = math.min(capacity, tokens + (elapsed * refillPerMs))
  lastTs = nowMs
end

local allowed = 0
local retryAfterMs = 0

if tokens >= cost then
  tokens = tokens - cost
  allowed = 1
else
  allowed = 0
  retryAfterMs = math.ceil((cost - tokens) / refillPerMs)
end

redis.call('HMSET', key, 'tokens', string.format('%.6f', tokens), 'ts', tostring(lastTs))
redis.call('EXPIRE', key, ttlSec)

return { allowed, math.floor(tokens), retryAfterMs }
`;

export function createMemoryTokenBucketStore({ maxBuckets = 10000 } = {}) {
  const buckets = new Map();

  function touch(key, state) {
    if (buckets.has(key)) {
      buckets.delete(key);
    } else if (buckets.size >= maxBuckets) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey !== undefined) {
        buckets.delete(oldestKey);
      }
    }
    buckets.set(key, state);
  }

  return {
    size() {
      return buckets.size;
    },

    consume(key, { capacity, refillPerMs, nowMs, cost = 1 }) {
      const existing = buckets.get(key);
      let tokens;

      if (!existing) {
        tokens = capacity;
      } else {
        const elapsed = Math.max(0, nowMs - existing.lastTs);
        tokens = Math.min(capacity, existing.tokens + elapsed * refillPerMs);
      }

      if (tokens >= cost) {
        const nextTokens = tokens - cost;
        touch(key, { tokens: nextTokens, lastTs: nowMs });
        return {
          allowed: true,
          remaining: Math.floor(nextTokens),
          retryAfterMs: 0,
          resetSec: Math.ceil((capacity - nextTokens) / (refillPerMs * 1000)),
        };
      }

      touch(key, { tokens, lastTs: nowMs });
      const retryAfterMs = Math.ceil((cost - tokens) / refillPerMs);
      return {
        allowed: false,
        remaining: 0,
        retryAfterMs,
        resetSec: Math.ceil(retryAfterMs / 1000),
      };
    },
  };
}

function resolveClientKey(req) {
  return String(req.ip || req.socket?.remoteAddress || 'unknown');
}

export function createTokenBucketLimiter({
  prefix,
  capacity,
  refillPerSec,
  message,
  cost = 1,
  maxMemoryBuckets = 10000,
  skipIf = null,
  enabled = () => !env.IS_TEST,
  now = () => Date.now(),
  redisClient = getRedisClient,
  readyCheck = isRedisReady,
} = {}) {
  const refillPerMs = refillPerSec / 1000;
  const fullRefillSec = Math.max(60, Math.ceil((capacity / refillPerSec) * 2));
  const memoryStore = createMemoryTokenBucketStore({ maxBuckets: maxMemoryBuckets });

  async function consumeRedis(redis, bucketKey, nowMs) {
    const res = await redis.eval(
      TOKEN_BUCKET_LUA,
      1,
      bucketKey,
      String(capacity),
      String(refillPerMs),
      String(nowMs),
      String(cost),
      String(fullRefillSec)
    );
    const allowed = Number(res?.[0]) === 1;
    const remaining = Math.max(0, Number(res?.[1] ?? 0));
    const retryAfterMs = Math.max(0, Number(res?.[2] ?? 0));
    const resetSec = allowed
      ? Math.ceil((capacity - remaining) / (refillPerMs * 1000))
      : Math.max(1, Math.ceil(retryAfterMs / 1000));

    return { allowed, remaining, retryAfterMs, resetSec };
  }

  return async function tokenBucketMiddleware(req, res, next) {
    const isEnabled = typeof enabled === 'function' ? enabled(req) : Boolean(enabled);
    if (!isEnabled) return next();
    if (skipIf && skipIf(req)) return next();

    const nowMs = now();
    const clientKey = resolveClientKey(req);
    const redisKey = `autoza:tb:${prefix}:${clientKey}`;

    let verdict = null;
    const redis = typeof redisClient === 'function' ? redisClient() : redisClient;
    const redisAvailable = Boolean(redis && typeof redis.eval === 'function' && readyCheck());

    if (redisAvailable) {
      try {
        verdict = await consumeRedis(redis, redisKey, nowMs);
      } catch (err) {
        logger.warn({ err: err.message, prefix }, 'Redis token bucket eval failed; falling back to memory bucket');
      }
    }

    if (!verdict) {
      verdict = memoryStore.consume(clientKey, {
        capacity,
        refillPerMs,
        nowMs,
        cost,
      });
    }

    res.setHeader('RateLimit-Limit', String(capacity));
    res.setHeader('RateLimit-Remaining', String(verdict.remaining));
    res.setHeader('RateLimit-Reset', String(Math.max(0, verdict.resetSec)));

    if (!verdict.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil(verdict.retryAfterMs / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));

      recordRuntimeLog({
        level: 'WARN',
        action: 'RATE_LIMIT_EXCEEDED',
        entityType: 'rate_limit',
        message: `${req.method} ${String(req.originalUrl || req.url || '').split('?')[0]} -> 429 Token bucket exhausted`,
        metadata: {
          bucket: prefix,
          retryAfterSec,
          capacity,
        },
        requestId: req.requestId ?? null,
        ipAddress: clientKey,
      });

      return sendError(res, {
        statusCode: 429,
        code: 'RATE_LIMIT_EXCEEDED',
        message,
      });
    }

    return next();
  };
}

// Public API token bucket tuned for shared proxy/NAT egress: 120 burst, steady 2 req/sec (120/min)
export const publicApiLimiter = createTokenBucketLimiter({
  prefix: 'public',
  capacity: 120,
  refillPerSec: 2,
  skipIf: (req) => req.path.startsWith('/admin'),
  message: 'Too many requests from this IP, please try again shortly.',
});

// Separate authenticated SuperAdmin API bucket so dashboard/media work never collides with minimal public limits
export const adminApiLimiter = createTokenBucketLimiter({
  prefix: 'admin_api',
  capacity: 90,
  refillPerSec: 1.5,
  message: 'Admin API rate limit exceeded, please slow down briefly.',
});

// Strict login brute-force token bucket: 8 burst, refills ~1 token every 112.5 seconds
export const authLoginLimiter = createTokenBucketLimiter({
  prefix: 'auth_login',
  capacity: 8,
  refillPerSec: 8 / (15 * 60),
  message: 'Too many login attempts, please wait before trying again.',
});

// Tight unauthenticated inquiry write token bucket: 5 burst, refills 1 token every 3 minutes
export const inquiryLimiter = createTokenBucketLimiter({
  prefix: 'inquiry',
  capacity: 5,
  refillPerSec: 5 / (15 * 60),
  message: 'Too many inquiry requests, please try again shortly.',
});
