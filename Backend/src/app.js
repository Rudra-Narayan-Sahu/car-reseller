import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { AuthorizationError } from './errors/AppError.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { publicApiLimiter } from './middlewares/rateLimiters.js';
import { requestContext } from './middlewares/requestContext.js';
import { healthRouter } from './modules/health/health.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');

  // Security headers & compression
  app.use(helmet());
  app.use(compression());

  // Strict origin-checked CORS for React public & admin frontends
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true); // Allow curl, server-to-server, and health checks
        if (env.CORS_ALLOWED_ORIGINS.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AuthorizationError(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Requested-With'],
      exposedHeaders: ['X-Request-Id'],
    })
  );

  // Request correlation ID & structured Pino logging
  app.use(requestContext);

  // Body & cookie parsers with safe payload limits
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());

  // Health probes (not rate-limited)
  app.use('/health', healthRouter);

  // Public baseline rate limiting on API surface
  app.use('/api/v1', publicApiLimiter);

  // Placeholder mount point for v1 routes (Milestones 2-5)
  app.get('/api/v1', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'Autoza REST API',
        version: 'v1',
        status: 'core-foundation-ready',
      },
      requestId: res.req?.requestId ?? null,
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
