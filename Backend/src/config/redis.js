import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

let redisClient = null;
let redisReady = false;

if (env.REDIS_URL) {
  redisClient = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    connectTimeout: 3000,
    keepAlive: 10000,
    commandTimeout: env.REDIS_COMMAND_TIMEOUT_MS,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    enableReadyCheck: true,
    retryStrategy(times) {
      if (times > 5) return null; // Stop aggressive reconnect loops; fallback to TiDB
      return Math.min(times * 250, 2000);
    },
  });

  redisClient.on('ready', () => {
    redisReady = true;
    logger.info('Redis connection ready');
  });

  redisClient.on('error', (err) => {
    redisReady = false;
    logger.warn({ err: err.message }, 'Redis error; cache fallback mode active');
  });

  redisClient.on('close', () => {
    redisReady = false;
  });
}

export function getRedisClient() {
  return redisClient;
}

export function isRedisReady() {
  return Boolean(redisClient && redisReady && redisClient.status === 'ready');
}

export async function connectRedisIfConfigured() {
  if (!redisClient) {
    logger.warn('REDIS_URL is not configured; running with direct TiDB fallback');
    return false;
  }
  try {
    await redisClient.connect();
    await redisClient.ping();
    redisReady = true;
    return true;
  } catch (err) {
    redisReady = false;
    logger.warn({ err: err.message }, 'Initial Redis connection failed; continuing with TiDB fallback');
    return false;
  }
}

export async function pingRedis() {
  if (!redisClient) return 'not_configured';
  try {
    const res = await redisClient.ping();
    return res === 'PONG' ? 'up' : 'degraded';
  } catch {
    return 'down';
  }
}

export async function closeRedisConnection() {
  if (!redisClient) return;
  try {
    await redisClient.quit();
    logger.info('Redis connection closed');
  } catch {
    redisClient.disconnect();
  }
}
