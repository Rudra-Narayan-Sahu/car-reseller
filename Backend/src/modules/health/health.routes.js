import { Router } from 'express';
import { db } from '../../config/database.js';
import { pingRedis } from '../../config/redis.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const healthRouter = Router();

healthRouter.get('/live', (_req, res) => {
  return sendSuccess(res, {
    data: {
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

healthRouter.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    let dbStatus = 'down';
    try {
      await db.raw('SELECT 1');
      dbStatus = 'up';
    } catch {
      dbStatus = 'down';
    }

    const redisStatus = await pingRedis();
    const isReady = dbStatus === 'up';

    return res.status(isReady ? 200 : 503).json({
      success: isReady,
      data: {
        status: isReady ? (redisStatus === 'down' ? 'degraded' : 'ready') : 'unavailable',
        checks: {
          tidb: dbStatus,
          redis: redisStatus,
        },
        timestamp: new Date().toISOString(),
      },
      requestId: res.req?.requestId ?? null,
    });
  })
);
