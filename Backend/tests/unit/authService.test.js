import { describe, expect, it, vi } from 'vitest';
import { createAuthService, hashPassword, hashRefreshToken } from '../../src/modules/auth/auth.service.js';

function createInMemoryAuthDeps(initialAdmins = []) {
  const admins = initialAdmins.map((a) => ({ ...a }));
  const tokens = [];
  const audits = [];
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
        replaced_by_token_id: null,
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
        if (t.token_family_id === familyId && !t.revoked_at) {
          t.revoked_at = new Date();
        }
      }
    },
    async revokeAllAdminTokens(_ex, adminId) {
      for (const t of tokens) {
        if (t.admin_id === adminId && !t.revoked_at) {
          t.revoked_at = new Date();
        }
      }
    },
    async updateAdminPassword(_trx, adminId, passwordHash) {
      const a = admins.find((x) => x.id === adminId);
      if (a) {
        a.password_hash = passwordHash;
        a.password_changed_at = new Date();
        a.failed_login_attempts = 0;
        a.locked_until = null;
      }
    },
  };

  const auditSvc = {
    record: vi.fn(async (_ex, entry) => {
      audits.push(entry);
    }),
  };

  return { mockDb, authRepo, auditSvc, admins, tokens, audits };
}

describe('AuthService security flows (Milestone 2)', () => {
  it('stores hashed refresh tokens (never plaintext) and rotates within the same family', async () => {
    const pwHash = await hashPassword('StrongPass1234');
    const deps = createInMemoryAuthDeps([
      {
        id: 1,
        email: 'admin@autoza.local',
        full_name: 'Super Admin',
        password_hash: pwHash,
        role: 'SUPER_ADMIN',
        is_active: true,
        failed_login_attempts: 0,
        locked_until: null,
      },
    ]);

    const svc = createAuthService({ db: deps.mockDb, authRepo: deps.authRepo, auditSvc: deps.auditSvc });
    const loginRes = await svc.login({ email: 'admin@autoza.local', password: 'StrongPass1234' });

    expect(loginRes.accessToken).toBeTruthy();
    expect(deps.tokens).toHaveLength(1);
    expect(deps.tokens[0].token_hash).toBe(hashRefreshToken(loginRes.refreshToken));
    expect(deps.tokens[0].token_hash).not.toBe(loginRes.refreshToken);

    const refreshRes = await svc.refresh({ rawRefreshToken: loginRes.refreshToken });
    expect(refreshRes.refreshToken).not.toBe(loginRes.refreshToken);
    expect(deps.tokens).toHaveLength(2);
    expect(deps.tokens[0].revoked_at).not.toBeNull();
    expect(deps.tokens[1].token_family_id).toBe(deps.tokens[0].token_family_id);

    // Replaying the already-rotated first token must revoke the entire family
    await expect(svc.refresh({ rawRefreshToken: loginRes.refreshToken })).rejects.toMatchObject({
      statusCode: 401,
    });
    expect(deps.tokens[1].revoked_at).not.toBeNull();
    expect(deps.audits.some((a) => a.action === 'AUTH_REFRESH_REUSE_DETECTED')).toBe(true);
  });

  it('locks account with 423 after 5 consecutive failed logins', async () => {
    const pwHash = await hashPassword('StrongPass1234');
    const deps = createInMemoryAuthDeps([
      {
        id: 1,
        email: 'admin@autoza.local',
        full_name: 'Super Admin',
        password_hash: pwHash,
        role: 'SUPER_ADMIN',
        is_active: true,
        failed_login_attempts: 0,
        locked_until: null,
      },
    ]);

    const svc = createAuthService({ db: deps.mockDb, authRepo: deps.authRepo, auditSvc: deps.auditSvc });

    for (let i = 0; i < 5; i += 1) {
      await expect(svc.login({ email: 'admin@autoza.local', password: 'WrongPassword!' })).rejects.toMatchObject({
        statusCode: 401,
      });
    }

    await expect(svc.login({ email: 'admin@autoza.local', password: 'StrongPass1234' })).rejects.toMatchObject({
      statusCode: 423,
      code: 'ACCOUNT_LOCKED',
    });
  }, 15000);

  it('revokes all active sessions upon password change', async () => {
    const pwHash = await hashPassword('OldStrongPass123');
    const deps = createInMemoryAuthDeps([
      {
        id: 1,
        email: 'admin@autoza.local',
        full_name: 'Super Admin',
        password_hash: pwHash,
        role: 'SUPER_ADMIN',
        is_active: true,
        failed_login_attempts: 0,
        locked_until: null,
      },
    ]);

    const svc = createAuthService({ db: deps.mockDb, authRepo: deps.authRepo, auditSvc: deps.auditSvc });
    const session1 = await svc.login({ email: 'admin@autoza.local', password: 'OldStrongPass123' });

    await svc.changePassword({
      adminId: 1,
      currentPassword: 'OldStrongPass123',
      newPassword: 'NewStrongPass456',
    });

    expect(deps.tokens.every((t) => t.revoked_at !== null)).toBe(true);
    await expect(svc.login({ email: 'admin@autoza.local', password: 'OldStrongPass123' })).rejects.toMatchObject({
      statusCode: 401,
    });
    const session2 = await svc.login({ email: 'admin@autoza.local', password: 'NewStrongPass456' });
    expect(session2.accessToken).not.toBe(session1.accessToken);
  }, 15000);
});
