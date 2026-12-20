import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../src/config/env.js';

describe('loadEnv()', () => {
  it('ignores Windows OS USERNAME and maps DB_* and CLOUDINARY_URL cleanly', () => {
    const cfg = loadEnv({
      NODE_ENV: 'development',
      USERNAME: 'windows_os_user',
      DB_HOST: 'gateway01.ap-southeast-1.prod.aws.tidbcloud.com',
      DB_PORT: '4000',
      DB_USER: 'clusterPrefix.root',
      DB_PASSWORD: 'secret',
      DB_NAME: 'autoza_dev',
      PORT: '8080',
      CLOUDINARY_URL: 'cloudinary://123456:mysecret@mycloud',
      CLOUDINARY_CLOUD_NAME: 'cloudinary',
    });

    expect(cfg.PORT).toBe(8080);
    expect(cfg.DB_HOST).toBe('gateway01.ap-southeast-1.prod.aws.tidbcloud.com');
    expect(cfg.DB_PORT).toBe(4000);
    expect(cfg.DB_USER).toBe('clusterPrefix.root');
    expect(cfg.DB_NAME).toBe('autoza_dev');
    expect(cfg.DB_SSL_ENABLED).toBe(true);
    expect(cfg.CLOUDINARY_CLOUD_NAME).toBe('mycloud');
    expect(cfg.CLOUDINARY_API_KEY).toBe('123456');
    expect(cfg.CLOUDINARY_API_SECRET).toBe('mysecret');
  });

  it('rejects DB_NAME=sys and weak JWT_ACCESS_SECRET in production', () => {
    expect(() =>
      loadEnv({
        NODE_ENV: 'production',
        DB_HOST: 'tidb.example.com',
        DB_USER: 'app',
        DB_PASSWORD: 'pw',
        DB_NAME: 'sys',
        JWT_ACCESS_SECRET: 'short',
        CLOUDINARY_CLOUD_NAME: 'c',
        CLOUDINARY_API_KEY: 'k',
        CLOUDINARY_API_SECRET: 's',
      })
    ).toThrow();
  });

  it('normalizes trailing slashes in CORS_ORIGINS and supports COOKIE_SAME_SITE=none for Vercel/Render', () => {
    const cfg = loadEnv({
      NODE_ENV: 'production',
      DB_HOST: 'tidb.example.com',
      DB_USER: 'app',
      DB_PASSWORD: 'pw',
      DB_NAME: 'autoza_prod',
      JWT_ACCESS_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      CLOUDINARY_CLOUD_NAME: 'demo-cloud',
      CLOUDINARY_API_KEY: '123456',
      CLOUDINARY_API_SECRET: 'secret',
      COOKIE_SAME_SITE: 'NONE',
      CORS_ORIGINS: 'https://autoza-user.vercel.app/, https://autoza-admin.vercel.app/',
    });

    expect(cfg.COOKIE_SAME_SITE).toBe('none');
    expect(cfg.ENABLE_API_DOCS).toBe(false);
    expect(cfg.CORS_ALLOWED_ORIGINS).toEqual([
      'https://autoza-user.vercel.app',
      'https://autoza-admin.vercel.app',
    ]);
  });

  it('allows explicit ENABLE_API_DOCS opt-in in production only when requested', () => {
    const cfg = loadEnv({
      NODE_ENV: 'production',
      DB_HOST: 'tidb.example.com',
      DB_USER: 'app',
      DB_PASSWORD: 'pw',
      DB_NAME: 'autoza_prod',
      JWT_ACCESS_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      CLOUDINARY_CLOUD_NAME: 'demo-cloud',
      CLOUDINARY_API_KEY: '123456',
      CLOUDINARY_API_SECRET: 'secret',
      ENABLE_API_DOCS: 'true',
    });
    expect(cfg.ENABLE_API_DOCS).toBe(true);
  });
});
