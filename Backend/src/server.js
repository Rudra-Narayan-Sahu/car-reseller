import { bloomRegistry } from './cache/bloomRegistry.js';
import { configureCloudinary } from './config/cloudinary.js';
import { closeDatabaseConnection, db, verifyDatabaseConnection } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { closeRedisConnection, connectRedisIfConfigured } from './config/redis.js';
import { createApp } from './app.js';

async function bootstrap() {
  if (env.IS_JWT_SECRET_EPHEMERAL) {
    logger.warn('JWT_ACCESS_SECRET is unset or <32 chars; using ephemeral dev secret');
  }

  configureCloudinary();

  try {
    await verifyDatabaseConnection();
    logger.info({ db: env.DB_NAME, host: env.DB_HOST }, 'TiDB connection verified');
  } catch (err) {
    logger.error({ err: err.message }, 'TiDB initial connection check failed; starting server anyway for diagnostics');
  }

  await Promise.allSettled([
    bloomRegistry.syncAll(db).then(() => {
      logger.info({ bloom: bloomRegistry.getMetrics() }, 'In-memory Bloom filters boot sync complete');
    }),
    connectRedisIfConfigured(),
  ]);

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Autoza Backend listening');
  });

  // Align HTTP keep-alive & header timeouts above Render/CDN reverse-proxy idle limits (60s)
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.requestTimeout = 30000;

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Graceful shutdown initiated');

    const forceTimer = setTimeout(() => {
      logger.error('Forced shutdown after 10s timeout');
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    server.close(async () => {
      await Promise.allSettled([closeDatabaseConnection(), closeRedisConnection()]);
      logger.info('Shutdown complete');
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap();
