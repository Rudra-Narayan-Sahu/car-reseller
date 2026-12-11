import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createAuthenticateAdmin } from '../../src/middlewares/authenticateAdmin.js';
import { createAuthRouter } from '../../src/modules/auth/auth.routes.js';
import { createAuthService, hashPassword, signAccessToken } from '../../src/modules/auth/auth.service.js';

async function createTestAuthApp() {
  const pwHash = await hashPassword('AdminPass12345');
  const admins = [
    {
      id: 1,
      email: 'admin@autoza.local',
      full_name: 'Autoza Super Admin',
      password_hash: pwHash,
      role: 'SUPER_ADMIN',
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      password_changed_at: new Date(Date.now() - 60000),
    },
    {
      id: 2,
      email: 'viewer@autoza.local',
      full_name: 'Limited Staff',
      password_hash: pwHash,
      role: 'VIEWER',
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      password_changed_at: new Date(Date.now() - 60000),
    },
  ];
  const tokens = [];
  let nextTokenId = 1;

  const mockDb = {
    async transaction(fn) {
      return fn(mockDb);
    },
  };

  const authRepo = {
    async findAdminByEmail(_ex, email) {
      return admins.find((a) => a.email === email) || null;
    },
    async findAdminById(_ex, id) {
      return admins.find((a) => a.id === id) || null;
    },
    async updateLoginFailure(_ex, id, { failedAttempts, lockedUntil }) {
      const a = admins.find((x) => x.id === id);
      if (a) {
        a.failed_login_attempts = failedAttempts;
        a.locked_until = lockedUntil;
      }
    },
    async markLoginSuccess(_trx, id) {
      const a = admins.find((x) => x.id === id);
      if (a) {
        a.failed_login_attempts = 0;
        a.locked_until = null;
        a.last_login_at = new Date();
      }
    },
    async insertRefreshToken(_trx, data) {
      const row = {
        id: nextTokenId++,
        admin_id: data.adminId,
        token_hash: data.tokenHash,
        token_family_id: data.tokenFamilyId,
        expires_at: data.expiresAt,
        revoked_at: null,
      };
      tokens.push(row);
      return row.id;
    },
    async findRefreshTokenByHashForUpdate(_trx, tokenHash) {
      return tokens.find((t) => t.token_hash === tokenHash) || null;
    },
    async findRefreshTokenByHash(_ex, tokenHash) {
      return tokens.find((t) => t.token_hash === tokenHash) || null;
    },
    async revokeRefreshToken(_trx, tokenId, { replacedByTokenId = null } = {}) {
      const t = tokens.find((x) => x.id === tokenId);
      if (t) {
        t.revoked_at = new Date();
        t.replaced_by_token_id = replacedByTokenId;
      }
    },
    async revokeTokenFamily(_ex, familyId) {
      for (const t of tokens) {
        if (t.token_family_id === familyId && !t.revoked_at) t.revoked_at = new Date();
      }
    },
    async revokeAllAdminTokens(_ex, adminId) {
      for (const t of tokens) {
        if (t.admin_id === adminId && !t.revoked_at) t.revoked_at = new Date();
      }
    },
    async updateAdminPassword(_trx, adminId, passwordHash) {
      const a = admins.find((x) => x.id === adminId);
      if (a) {
        a.password_hash = passwordHash;
        a.password_changed_at = new Date();
      }
    },
  };

  const auditSvc = { async record() {} };
  const authSvc = createAuthService({ db: mockDb, authRepo, auditSvc });
  const authMiddleware = createAuthenticateAdmin({ findAdminById: (id) => authRepo.findAdminById(mockDb, id) });

  const app = createApp({
    authRouter: createAuthRouter({
      authSvc,
      authMiddleware,
      loginLimiter: (_req, _res, next) => next(),
    }),
  });

  return { app, admins };
}

describe('Admin Auth HTTP Integration (Milestone 2)', () => {
  it('completes login -> /me -> CSRF-protected refresh -> replay block -> logout', async () => {
    const { app } = await createTestAuthApp();

    // Unauthenticated /me returns 401
    const unauthMe = await request(app).get('/api/v1/admin/auth/me');
    expect(unauthMe.status).toBe(401);

    // Login issues Bearer JWT + HttpOnly refresh cookie
    const loginRes = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@autoza.local', password: 'AdminPass12345' });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.accessToken).toBeTruthy();
    expect(loginRes.body.data.admin.password_hash).toBeUndefined();

    const setCookies = loginRes.headers['set-cookie'];
    expect(setCookies[0]).toContain('autoza_rt=');
    expect(setCookies[0]).toContain('HttpOnly');
    expect(setCookies[0]).toContain('SameSite=Strict');

    const firstCookie = setCookies[0].split(';')[0];
    const accessToken = loginRes.body.data.accessToken;

    // Authenticated /me succeeds
    const meRes = await request(app)
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.admin.role).toBe('SUPER_ADMIN');

    // Refresh without X-Requested-With fails CSRF guard (403)
    const csrfFail = await request(app)
      .post('/api/v1/admin/auth/refresh')
      .set('Cookie', firstCookie);
    expect(csrfFail.status).toBe(403);

    // Refresh with disallowed Origin fails CSRF guard (403)
    const originFail = await request(app)
      .post('/api/v1/admin/auth/refresh')
      .set('Cookie', firstCookie)
      .set('Origin', 'https://evil.example.com')
      .set('X-Requested-With', 'AutozaAdmin');
    expect(originFail.status).toBe(403);

    // Valid refresh rotates cookie
    const refreshRes = await request(app)
      .post('/api/v1/admin/auth/refresh')
      .set('Cookie', firstCookie)
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'AutozaAdmin');
    expect(refreshRes.status).toBe(200);
    const secondCookie = refreshRes.headers['set-cookie'][0].split(';')[0];
    expect(secondCookie).not.toBe(firstCookie);

    // Replaying firstCookie triggers reuse detection (401) and kills secondCookie too
    const replayRes = await request(app)
      .post('/api/v1/admin/auth/refresh')
      .set('Cookie', firstCookie)
      .set('X-Requested-With', 'AutozaAdmin');
    expect(replayRes.status).toBe(401);

    const secondAfterRevoke = await request(app)
      .post('/api/v1/admin/auth/refresh')
      .set('Cookie', secondCookie)
      .set('X-Requested-With', 'AutozaAdmin');
    expect(secondAfterRevoke.status).toBe(401);

    // Logout clears cookie
    const logoutRes = await request(app)
      .post('/api/v1/admin/auth/logout')
      .set('Cookie', secondCookie)
      .set('X-Requested-With', 'AutozaAdmin');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers['set-cookie'][0]).toContain('autoza_rt=;');
  });

  it('enforces RBAC 403 for non-SUPER_ADMIN and invalidates old JWT after password change', async () => {
    const { app, admins } = await createTestAuthApp();

    const viewerToken = await signAccessToken({
      adminId: 2,
      role: 'VIEWER',
      email: 'viewer@autoza.local',
      passwordChangedAt: admins[1].password_changed_at,
    });

    const rbacRes = await request(app)
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(rbacRes.status).toBe(403);

    const loginRes = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@autoza.local', password: 'AdminPass12345' });
    const oldAccess = loginRes.body.data.accessToken;

    const changeRes = await request(app)
      .post('/api/v1/admin/auth/change-password')
      .set('Authorization', `Bearer ${oldAccess}`)
      .send({
        current_password: 'AdminPass12345',
        new_password: 'BrandNewPass999',
      });
    expect(changeRes.status).toBe(200);

    // Old JWT issued before password_changed_at must now be rejected
    const oldTokenCheck = await request(app)
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${oldAccess}`);
    expect(oldTokenCheck.status).toBe(401);

    // New login immediately after password change must work in the same second
    const reloginRes = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'admin@autoza.local', password: 'BrandNewPass999' });
    expect(reloginRes.status).toBe(200);

    const newMeRes = await request(app)
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${reloginRes.body.data.accessToken}`);
    expect(newMeRes.status).toBe(200);
  });
});
