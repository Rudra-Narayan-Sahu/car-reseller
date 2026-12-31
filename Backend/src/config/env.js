import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

/**
 * Parse cloudinary://api_key:api_secret@cloud_name if present.
 * Allows recovering the true cloud name when CLOUDINARY_CLOUD_NAME is missing or misconfigured.
 */
function parseCloudinaryUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'cloudinary:') return null;
    return {
      apiKey: decodeURIComponent(parsed.username),
      apiSecret: decodeURIComponent(parsed.password),
      cloudName: parsed.hostname,
    };
  } catch {
    return null;
  }
}

function buildRawEnvInput(source = process.env) {
  const isLegacyTidbPort = !source.DB_PORT && source.HOST && source.PORT === '4000';
  const resolvedAppPort = source.APP_PORT || (isLegacyTidbPort ? '8080' : source.PORT) || '8080';

  const parsedCloudinary = parseCloudinaryUrl(source.CLOUDINARY_URL);
  const explicitCloudName =
    source.CLOUDINARY_CLOUD_NAME && source.CLOUDINARY_CLOUD_NAME !== 'cloudinary'
      ? source.CLOUDINARY_CLOUD_NAME
      : undefined;

  return {
    NODE_ENV: source.NODE_ENV || 'development',
    PORT: resolvedAppPort,
    LOG_LEVEL: source.LOG_LEVEL || 'info',
    TRUST_PROXY: source.TRUST_PROXY ?? '1',

    DB_HOST: source.DB_HOST || source.HOST || '127.0.0.1',
    DB_PORT: source.DB_PORT || (source.HOST && source.PORT ? source.PORT : '4000'),
    DB_USER: source.DB_USER || 'root',
    DB_PASSWORD: source.DB_PASSWORD ?? source.PASSWORD ?? '',
    DB_NAME: source.DB_NAME || source.DATABASE || 'autoza_dev',
    DB_SSL_ENABLED: source.DB_SSL_ENABLED ?? (String(source.DB_HOST || source.HOST || '').includes('tidbcloud.com') ? 'true' : 'false'),
    DB_SSL_REJECT_UNAUTHORIZED: source.DB_SSL_REJECT_UNAUTHORIZED ?? 'true',
    DB_POOL_MIN: source.DB_POOL_MIN || '2',
    DB_POOL_MAX: source.DB_POOL_MAX || '10',

    REDIS_URL: source.REDIS_URL || '',
    REDIS_COMMAND_TIMEOUT_MS: source.REDIS_COMMAND_TIMEOUT_MS || '1500',

    JWT_ACCESS_SECRET: source.JWT_ACCESS_SECRET || '',
    JWT_ACCESS_EXPIRES_IN: source.JWT_ACCESS_EXPIRES_IN || '15m',
    REFRESH_TOKEN_TTL_DAYS: source.REFRESH_TOKEN_TTL_DAYS || '7',
    COOKIE_DOMAIN: source.COOKIE_DOMAIN || '',
    COOKIE_SAME_SITE: (source.COOKIE_SAME_SITE || 'strict').toLowerCase(),
    CORS_ORIGINS:
      source.CORS_ORIGINS ||
      'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174,http://superadmin.localhost:5173,http://superadmin.localhost:5174',

    CLOUDINARY_CLOUD_NAME: explicitCloudName || parsedCloudinary?.cloudName || '',
    CLOUDINARY_API_KEY: source.CLOUDINARY_API_KEY || parsedCloudinary?.apiKey || '',
    CLOUDINARY_API_SECRET: source.CLOUDINARY_API_SECRET || source.CLOUDINARY_API || parsedCloudinary?.apiSecret || '',

    ENABLE_API_DOCS: source.ENABLE_API_DOCS ?? 'false',
    PUBLIC_SITE_URL: source.PUBLIC_SITE_URL || 'https://www.mahaveermotorspandrabbsr.com',
    WHATSAPP_BUSINESS_PHONE: source.WHATSAPP_BUSINESS_PHONE || '',
  };
}

const booleanString = z
  .union([z.boolean(), z.string()])
  .transform((val) => {
    if (typeof val === 'boolean') return val;
    return ['true', '1', 'yes', 'on'].includes(val.trim().toLowerCase());
  });

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(8080),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(1),

    DB_HOST: z.string().min(1),
    DB_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DB_USER: z.string().min(1),
    DB_PASSWORD: z.string(),
    DB_NAME: z.string().min(1),
    DB_SSL_ENABLED: booleanString,
    DB_SSL_REJECT_UNAUTHORIZED: booleanString,
    DB_POOL_MIN: z.coerce.number().int().min(0).max(50).default(2),
    DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),

    REDIS_URL: z.string().optional().default(''),
    REDIS_COMMAND_TIMEOUT_MS: z.coerce.number().int().min(200).max(10000).default(1500),

    JWT_ACCESS_SECRET: z.string().optional().default(''),
    JWT_ACCESS_EXPIRES_IN: z.string().min(2).default('15m'),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    COOKIE_DOMAIN: z.string().optional().default(''),
    COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('strict'),
    CORS_ORIGINS: z.string().min(1),

    CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
    CLOUDINARY_API_KEY: z.string().optional().default(''),
    CLOUDINARY_API_SECRET: z.string().optional().default(''),

    ENABLE_API_DOCS: booleanString,
    PUBLIC_SITE_URL: z
      .string()
      .trim()
      .url()
      .optional()
      .default('https://www.mahaveermotorspandrabbsr.com')
      .transform((val) => val.replace(/\/+$/, '')),
    WHATSAPP_BUSINESS_PHONE: z
      .string()
      .regex(/^\d{7,15}$|^$/, 'WHATSAPP_BUSINESS_PHONE must contain 7-15 digits without + or spaces')
      .optional()
      .default(''),
  })
  .superRefine((cfg, ctx) => {
    if (cfg.NODE_ENV === 'production') {
      if (cfg.DB_NAME.toLowerCase() === 'sys') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DB_NAME'],
          message: 'DB_NAME cannot be "sys" in production. Use a dedicated Autoza schema.',
        });
      }
      if (!cfg.JWT_ACCESS_SECRET || cfg.JWT_ACCESS_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET must be at least 32 characters in production.',
        });
      }
      if (!cfg.CLOUDINARY_CLOUD_NAME || !cfg.CLOUDINARY_API_KEY || !cfg.CLOUDINARY_API_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['CLOUDINARY_CLOUD_NAME'],
          message: 'All three Cloudinary credentials are required in production.',
        });
      }
    }
  });

export function loadEnv(source = process.env) {
  const raw = buildRawEnvInput(source);
  const parsed = envSchema.parse(raw);

  // Ephemeral fallback secret ONLY for non-production local/test runs when JWT_ACCESS_SECRET is unset
  const jwtAccessSecret =
    parsed.JWT_ACCESS_SECRET && parsed.JWT_ACCESS_SECRET.length >= 32
      ? parsed.JWT_ACCESS_SECRET
      : crypto.createHash('sha256').update(`autoza-dev-${parsed.DB_HOST}`).digest('hex');

  const corsOrigins = parsed.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return Object.freeze({
    ...parsed,
    JWT_ACCESS_SECRET: jwtAccessSecret,
    IS_JWT_SECRET_EPHEMERAL: !parsed.JWT_ACCESS_SECRET || parsed.JWT_ACCESS_SECRET.length < 32,
    CORS_ALLOWED_ORIGINS: corsOrigins,
    IS_PRODUCTION: parsed.NODE_ENV === 'production',
    IS_TEST: parsed.NODE_ENV === 'test',
  });
}

export const env = loadEnv();

export function getDatabaseConnectionConfig(overrideDatabase) {
  return {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: overrideDatabase ?? env.DB_NAME,
    charset: 'utf8mb4',
    timezone: 'Z',
    connectTimeout: 5000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    ...(env.DB_SSL_ENABLED
      ? {
          ssl: {
            minVersion: 'TLSv1.2',
            rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED,
          },
        }
      : {}),
  };
}
