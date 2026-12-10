import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('Express core app (Phases 2-4)', () => {
  const app = createApp();

  it('GET /health/live returns 200 with X-Request-Id and security headers', async () => {
    const res = await request(app).get('/health/live').set('X-Request-Id', 'req_test_12345');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBe('req_test_12345');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('GET /api/v1 returns foundation status envelope', async () => {
    const res = await request(app).get('/api/v1');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.version).toBe('v1');
  });

  it('unknown route returns standardized 404 JSON error without stack trace', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.stack).toBeUndefined();
  });
});
