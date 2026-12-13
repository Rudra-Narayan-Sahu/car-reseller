import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { env } from '../config/env.js';
import { getRedisClient, isRedisReady } from '../config/redis.js';
import { sendError } from '../utils/response.js';

function createRedisStore(prefix) {
  const redis = getRedisClient();
  if (!redis) return undefined;

  const store = new RedisStore({
    prefix: `autoza:rl:${prefix}:`,
    sendCommand: (...args) => {
      if (!isRedisReady()) {
        return Promise.reject(new Error('Redis not ready'));
      }
      return redis.call(...args);
    },
  });

  // Prevent unhandled rejection crashes if Redis drops mid-handshake during script preload
  Promise.resolve(store.incrementScriptSha).catch(() => {});
  Promise.resolve(store.getScriptSha).catch(() => {});

  return store;
}

function buildLimiter({ prefix, windowMs, max, message }) {
  const baseOptions = {
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    passOnStoreError: true,
    skip: () => env.IS_TEST,
    handler: (_req, res) =>
      sendError(res, {
        statusCode: 429,
        code: 'RATE_LIMIT_EXCEEDED',
        message,
      }),
  };

  const memoryLimiter = rateLimit(baseOptions);
  let redisLimiter = null;

  return (req, res, next) => {
    if (env.IS_TEST) return next();

    if (isRedisReady()) {
      if (!redisLimiter) {
        redisLimiter = rateLimit({
          ...baseOptions,
          store: createRedisStore(prefix),
        });
      }
      return redisLimiter(req, res, next);
    }

    return memoryLimiter(req, res, next);
  };
}

export const publicApiLimiter = buildLimiter({
  prefix: 'public',
  windowMs: 60 * 1000,
  max: 120,
  message: 'Too many requests from this IP, please try again shortly.',
});

export const authLoginLimiter = buildLimiter({
  prefix: 'auth_login',
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts, please wait 15 minutes before trying again.',
});

export const inquiryLimiter = buildLimiter({
  prefix: 'inquiry',
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many inquiry requests, please try again shortly.',
});
