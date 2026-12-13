import mysql from 'mysql2/promise';
import { env, getDatabaseConnectionConfig } from '../src/config/env.js';

const RESERVED_SCHEMAS = new Set(['sys', 'mysql', 'information_schema', 'performance_schema']);

async function main() {
  if (env.DB_HOST.includes('tidbcloud.com') && !env.DB_USER.includes('.')) {
    throw new Error(
      'DB_USER is missing the TiDB Cloud cluster prefix (e.g. <prefix>.root). Rename USERNAME to DB_USER in Backend/.env (Windows reserves USERNAME).'
    );
  }

  const targetDb = (process.env.TARGET_DB_NAME || env.DB_NAME || 'autoza_dev').trim();
  if (!/^[a-zA-Z0-9_]{2,64}$/.test(targetDb) || RESERVED_SCHEMAS.has(targetDb.toLowerCase())) {
    throw new Error(`Invalid target schema name: "${targetDb}"`);
  }

  const connConfig = getDatabaseConnectionConfig('');
  delete connConfig.database;

  const connection = await mysql.createConnection(connConfig);
  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${targetDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    const [rows] = await connection.query('SELECT VERSION() AS version');
    console.log(`Database "${targetDb}" is ready on server version: ${rows[0]?.version}`);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('TiDB bootstrap failed:', err.message);
  process.exit(1);
});
