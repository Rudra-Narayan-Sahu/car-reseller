import { env, getDatabaseConnectionConfig } from './src/config/env.js';

const sharedPoolConfig = {
  min: env.DB_POOL_MIN,
  max: env.DB_POOL_MAX,
  acquireTimeoutMillis: 15000,
  idleTimeoutMillis: 30000,
  reapIntervalMillis: 1000,
  afterCreate(conn, done) {
    conn.query("SET time_zone = '+00:00'", (err) => {
      done(err, conn);
    });
  },
};

const baseConfig = {
  client: 'mysql2',
  connection: getDatabaseConnectionConfig(),
  pool: sharedPoolConfig,
  migrations: {
    directory: './migrations',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: './seeds',
  },
};

export default {
  development: baseConfig,
  test: {
    ...baseConfig,
    connection: {
      ...getDatabaseConnectionConfig(),
      database: process.env.TEST_DB_NAME || 'autoza_test',
    },
  },
  production: baseConfig,
};
