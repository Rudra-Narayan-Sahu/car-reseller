import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { mountOpenApiDocs } from './docs/openapi.js';
import { AuthorizationError } from './errors/AppError.js';
import { noStoreAdminCache } from './middlewares/cacheControl.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createHttpCompressionMiddleware } from './middlewares/httpCompression.js';
import { adminApiLimiter, publicApiLimiter } from './middlewares/rateLimiters.js';
import { requestContext } from './middlewares/requestContext.js';
import { adminsRouter as defaultAdminsRouter } from './modules/auth/admins.routes.js';
import { authRouter as defaultAuthRouter } from './modules/auth/auth.routes.js';
import { adminCarsRouter as defaultAdminCarsRouter } from './modules/cars/cars.admin.routes.js';
import { publicCarsRouter as defaultPublicCarsRouter } from './modules/cars/cars.public.routes.js';
import { catalogRouter as defaultCatalogRouter } from './modules/catalog/catalog.routes.js';
import { adminDashboardRouter as defaultAdminDashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { homeRouter as defaultHomeRouter } from './modules/home/home.routes.js';
import { adminLogsRouter as defaultAdminLogsRouter } from './modules/audit/audit.admin.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { adminInquiriesRouter as defaultAdminInquiriesRouter } from './modules/inquiries/inquiries.admin.routes.js';
import { publicInquiriesRouter as defaultPublicInquiriesRouter } from './modules/inquiries/inquiries.public.routes.js';
import { adminMediaRouter as defaultAdminMediaRouter } from './modules/media/media.routes.js';
import { recommendationRouter as defaultRecommendationRouter } from './modules/recommendations/recommendation.routes.js';
import { seoRouter as defaultSeoRouter } from './modules/seo/seo.routes.js';
import { adminShowroomQueriesRouter as defaultAdminShowroomQueriesRouter } from './modules/showroomQueries/showroomQueries.admin.routes.js';
import { publicShowroomQueriesRouter as defaultPublicShowroomQueriesRouter } from './modules/showroomQueries/showroomQueries.public.routes.js';

export function createApp({
  authRouter = defaultAuthRouter,
  adminsRouter = defaultAdminsRouter,
  adminCarsRouter = defaultAdminCarsRouter,
  adminMediaRouter = defaultAdminMediaRouter,
  adminDashboardRouter = defaultAdminDashboardRouter,
  adminLogsRouter = defaultAdminLogsRouter,
  adminInquiriesRouter = defaultAdminInquiriesRouter,
  adminShowroomQueriesRouter = defaultAdminShowroomQueriesRouter,
  publicCarsRouter = defaultPublicCarsRouter,
  catalogRouter = defaultCatalogRouter,
  homeRouter = defaultHomeRouter,
  recommendationRouter = defaultRecommendationRouter,
  publicInquiriesRouter = defaultPublicInquiriesRouter,
  publicShowroomQueriesRouter = defaultPublicShowroomQueriesRouter,
  seoRouter = defaultSeoRouter,
  enableApiDocs = !env.IS_PRODUCTION || env.ENABLE_API_DOCS,
} = {}) {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');

  // Security headers & Brotli/Gzip response compression
  app.use(helmet());
  app.use(createHttpCompressionMiddleware());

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
      allowedHeaders: ['Content-Type', 'Authorization', 'If-None-Match', 'X-Request-Id', 'X-Requested-With'],
      exposedHeaders: ['ETag', 'Cache-Control', 'X-Request-Id'],
    })
  );

  // Request correlation ID & structured Pino logging
  app.use(requestContext);

  // Body & cookie parsers with safe payload limits
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());

  // Health & SEO probes (not rate-limited under /api/v1)
  app.use('/health', healthRouter);
  app.use('/', seoRouter);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'Autoza REST API',
        version: 'v1',
        health: '/health/ready',
        ...(enableApiDocs ? { docs: '/api/v1/docs' } : {}),
      },
      requestId: res.req?.requestId ?? null,
    });
  });

  // Public baseline rate limiting on API surface
  app.use('/api/v1', publicApiLimiter);

  // API v1 Root & Mounted Domain Modules
  app.get('/api/v1', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'Autoza REST API',
        version: 'v1',
        status: 'ready',
      },
      requestId: res.req?.requestId ?? null,
    });
  });

  if (enableApiDocs) {
    mountOpenApiDocs(app);
  }

  app.use('/api/v1/home', homeRouter);
  app.use('/api/v1/cars', publicCarsRouter);
  app.use('/api/v1/recommendations', recommendationRouter);
  app.use('/api/v1/inquiries', publicInquiriesRouter);
  app.use('/api/v1/showroom-queries', publicShowroomQueriesRouter);
  app.use('/api/v1', catalogRouter);

  app.use('/api/v1/admin', noStoreAdminCache, adminApiLimiter);
  app.use('/api/v1/admin/auth', authRouter);
  app.use('/api/v1/admin/admins', adminsRouter);
  app.use('/api/v1/admin/dashboard', adminDashboardRouter);
  app.use('/api/v1/admin/logs', adminLogsRouter);
  app.use('/api/v1/admin/cars', adminCarsRouter);
  app.use('/api/v1/admin/inquiries', adminInquiriesRouter);
  app.use('/api/v1/admin/showroom-queries', adminShowroomQueriesRouter);
  app.use('/api/v1/admin', adminMediaRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
