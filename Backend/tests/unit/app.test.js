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

  it('hides OpenAPI/Swagger routes when enableApiDocs=false and enforces strict Swagger CSP when enabled', async () => {
    const prodLikeApp = createApp({ enableApiDocs: false });
    const specRes = await request(prodLikeApp).get('/api/v1/openapi.json');
    const docsRes = await request(prodLikeApp).get('/api/v1/docs/');
    const rootRes = await request(prodLikeApp).get('/');

    expect(specRes.status).toBe(404);
    expect(docsRes.status).toBe(404);
    expect(rootRes.body.data.docs).toBeUndefined();

    const devDocsRes = await request(app).get('/api/v1/docs/');
    expect(devDocsRes.status).toBe(200);
    expect(devDocsRes.headers['content-security-policy']).toContain("frame-ancestors 'none'");
  });

  it('maps oversized JSON payloads (>1mb) to 413 PAYLOAD_TOO_LARGE instead of 500', async () => {
    const bigPayload = 'x'.repeat(1024 * 1024 + 2048);
    const res = await request(app)
      .post('/api/v1/inquiries/whatsapp')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ note: bigPayload }));

    expect(res.status).toBe(413);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
