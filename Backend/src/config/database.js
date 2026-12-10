import knex from 'knex';
import knexConfig from '../../knexfile.js';
import { env } from './env.js';
import { logger } from './logger.js';

const environmentConfig = knexConfig[env.NODE_ENV] || knexConfig.development;

export const db = knex(environmentConfig);

export async function verifyDatabaseConnection() {
  if (env.DB_NAME.toLowerCase() === 'sys') {
    logger.warn('DB_NAME is currently "sys". Run `npm run db:bootstrap` and set DB_NAME=autoza_dev in .env.');
  }
  await db.raw('SELECT 1 AS ok');
}

export async function closeDatabaseConnection() {
  await db.destroy();
  logger.info('TiDB connection pool closed');
}
