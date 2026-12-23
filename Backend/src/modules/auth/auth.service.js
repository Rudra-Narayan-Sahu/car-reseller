import crypto from 'node:crypto';
import argon2 from 'argon2';
import { SignJWT } from 'jose';
import { bloomRegistry as defaultBloomRegistry } from '../../cache/bloomRegistry.js';
import { db as defaultDb } from '../../config/database.js';
import { env } from '../../config/env.js';
import { AppError, AuthenticationError, ConflictError, NotFoundError, ValidationError } from '../../errors/AppError.js';
import { AUDIT_ACTIONS, auditService as defaultAuditService } from '../audit/audit.service.js';
import { authRepository as defaultAuthRepository } from './auth.repository.js';
import { toAdminDTO } from './auth.schema.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const JWT_SECRET_BYTES = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

// Pre-computed dummy Argon2id hash to mitigate email-enumeration timing attacks
const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,t=3,p=1$c29tZXNhbHQxMjM0NTY3OA$R8pN5N1lA3c5Z7g3qQ8zW1kY2mX4vB6nL0pQ9rS8tU0';

export function hashRefreshToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex');
}

export async function hashPassword(plainPassword) {
  return argon2.hash(plainPassword, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(hash, plainPassword) {
  try {
    return await argon2.verify(hash, plainPassword);
  } catch {
    return false;
  }
}

export async function signAccessToken({ adminId, role, email, passwordChangedAt = null }) {
  const claims = {
    role,
    email,
    type: 'access',
    ...(passwordChangedAt ? { pwdAt: new Date(passwordChangedAt).getTime() } : {}),
  };

  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setJti(crypto.randomUUID())
    .setSubject(String(adminId))
    .setIssuer('autoza-api')
    .setAudience('autoza-admin')
    .setIssuedAt()
    .setExpirationTime(env.JWT_ACCESS_EXPIRES_IN)
    .sign(JWT_SECRET_BYTES);
}

export function createAuthService({
  db = defaultDb,
  authRepo = defaultAuthRepository,
  auditSvc = defaultAuditService,
  bloom = defaultBloomRegistry,
} = {}) {
  return {
    async login({ email, password, ipAddress, userAgent, requestId }) {
      const admin = bloom.mightContainAdminEmail(email)
        ? await authRepo.findAdminByEmail(db, email)
        : null;

      if (!admin || !admin.is_active) {
        await verifyPassword(DUMMY_PASSWORD_HASH, password);
        throw new AuthenticationError('Invalid email or password');
      }

      if (admin.locked_until && new Date(admin.locked_until).getTime() > Date.now()) {
        await auditSvc.record(db, {
          adminId: admin.id,
          action: AUDIT_ACTIONS.AUTH_LOGIN_LOCKED,
          entityType: 'admin',
          entityId: admin.id,
          ipAddress,
          requestId,
        });
        throw new AppError('Account temporarily locked due to repeated failed login attempts', {
          statusCode: 423,
          code: 'ACCOUNT_LOCKED',
        });
      }

      const validPassword = await verifyPassword(admin.password_hash, password);
      if (!validPassword) {
        const alreadyLockedDuringRace = await db.transaction(async (trx) => {
          const currentRow = authRepo.findAdminByIdForUpdate
            ? await authRepo.findAdminByIdForUpdate(trx, admin.id)
            : await authRepo.findAdminById(trx, admin.id);

          if (!currentRow) return false;

          if (currentRow.locked_until && new Date(currentRow.locked_until).getTime() > Date.now()) {
            await auditSvc.record(trx, {
              adminId: admin.id,
              action: AUDIT_ACTIONS.AUTH_LOGIN_LOCKED,
              entityType: 'admin',
              entityId: admin.id,
              ipAddress,
              requestId,
            });
            return true;
          }

          const priorLockExpired =
            currentRow.locked_until && new Date(currentRow.locked_until).getTime() <= Date.now();
          const currentAttempts = priorLockExpired ? 0 : Number(currentRow.failed_login_attempts || 0);
          const nextAttempts = currentAttempts + 1;
          const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
          const lockedUntil = shouldLock ? new Date(Date.now() + LOCK_DURATION_MS) : null;

          await authRepo.updateLoginFailure(trx, admin.id, {
            failedAttempts: nextAttempts,
            lockedUntil,
          });

          await auditSvc.record(trx, {
            adminId: admin.id,
            action: shouldLock ? AUDIT_ACTIONS.AUTH_LOGIN_LOCKED : AUDIT_ACTIONS.AUTH_LOGIN_FAILED,
            entityType: 'admin',
            entityId: admin.id,
            changes: { failed_attempts: nextAttempts, locked: shouldLock },
            ipAddress,
            requestId,
          });

          return false;
        });

        if (alreadyLockedDuringRace) {
          throw new AppError('Account temporarily locked due to repeated failed login attempts', {
            statusCode: 423,
            code: 'ACCOUNT_LOCKED',
          });
        }

        throw new AuthenticationError('Invalid email or password');
      }

      const rawRefreshToken = generateRefreshToken();
      const tokenHash = hashRefreshToken(rawRefreshToken);
      const tokenFamilyId = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

      await db.transaction(async (trx) => {
        await authRepo.markLoginSuccess(trx, admin.id);
        await authRepo.insertRefreshToken(trx, {
          adminId: admin.id,
          tokenHash,
          tokenFamilyId,
          userAgent,
          ipAddress,
          expiresAt,
        });
        await auditSvc.record(trx, {
          adminId: admin.id,
          action: AUDIT_ACTIONS.AUTH_LOGIN_SUCCESS,
          entityType: 'admin',
          entityId: admin.id,
          ipAddress,
          requestId,
        });
      });

      const accessToken = await signAccessToken({
        adminId: admin.id,
        role: admin.role,
        email: admin.email,
        passwordChangedAt: admin.password_changed_at,
      });

      return {
        accessToken,
        refreshToken: rawRefreshToken,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
        admin: toAdminDTO({ ...admin, last_login_at: new Date() }),
      };
    },

    async refresh({ rawRefreshToken, ipAddress, userAgent, requestId }) {
      if (!rawRefreshToken) {
        throw new AuthenticationError('Refresh token is missing');
      }

      const tokenHash = hashRefreshToken(rawRefreshToken);
      const nextRawRefreshToken = generateRefreshToken();
      const nextTokenHash = hashRefreshToken(nextRawRefreshToken);
      const nextExpiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

      const outcome = await db.transaction(async (trx) => {
        const tokenRow = await authRepo.findRefreshTokenByHashForUpdate(trx, tokenHash);
        if (!tokenRow) {
          return { status: 'INVALID' };
        }

        // Reuse detection: revoked token presented again -> revoke entire token family & commit!
        if (tokenRow.revoked_at !== null) {
          await authRepo.revokeTokenFamily(trx, tokenRow.token_family_id);
          await auditSvc.record(trx, {
            adminId: tokenRow.admin_id,
            action: AUDIT_ACTIONS.AUTH_REFRESH_REUSE_DETECTED,
            entityType: 'admin_refresh_token',
            entityId: tokenRow.id,
            changes: { token_family_id: tokenRow.token_family_id },
            ipAddress,
            requestId,
          });
          return { status: 'REUSE_DETECTED' };
        }

        if (new Date(tokenRow.expires_at).getTime() <= Date.now()) {
          await authRepo.revokeRefreshToken(trx, tokenRow.id);
          return { status: 'EXPIRED' };
        }

        const admin = await authRepo.findAdminById(trx, tokenRow.admin_id);
        if (!admin || !admin.is_active) {
          await authRepo.revokeTokenFamily(trx, tokenRow.token_family_id);
          return { status: 'INACTIVE_ADMIN' };
        }

        const newTokenId = await authRepo.insertRefreshToken(trx, {
          adminId: admin.id,
          tokenHash: nextTokenHash,
          tokenFamilyId: tokenRow.token_family_id,
          userAgent,
          ipAddress,
          expiresAt: nextExpiresAt,
        });

        await authRepo.revokeRefreshToken(trx, tokenRow.id, { replacedByTokenId: newTokenId });

        return { status: 'OK', admin };
      });

      if (outcome.status === 'REUSE_DETECTED') {
        throw new AuthenticationError('Refresh token reuse detected; session family revoked');
      }
      if (outcome.status === 'EXPIRED') {
        throw new AuthenticationError('Refresh token expired');
      }
      if (outcome.status !== 'OK') {
        throw new AuthenticationError('Invalid refresh token');
      }

      const accessToken = await signAccessToken({
        adminId: outcome.admin.id,
        role: outcome.admin.role,
        email: outcome.admin.email,
        passwordChangedAt: outcome.admin.password_changed_at,
      });

      return {
        accessToken,
        refreshToken: nextRawRefreshToken,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
        admin: toAdminDTO(outcome.admin),
      };
    },

    async logout({ rawRefreshToken, adminId = null, revokeAll = false, ipAddress, requestId }) {
      await db.transaction(async (trx) => {
        let resolvedAdminId = adminId;

        if (rawRefreshToken) {
          const tokenRow = await authRepo.findRefreshTokenByHash(trx, hashRefreshToken(rawRefreshToken));
          if (tokenRow) {
            resolvedAdminId = resolvedAdminId || tokenRow.admin_id;
            await authRepo.revokeTokenFamily(trx, tokenRow.token_family_id);
          }
        }

        if (revokeAll && resolvedAdminId) {
          await authRepo.revokeAllAdminTokens(trx, resolvedAdminId);
        }

        if (resolvedAdminId) {
          await auditSvc.record(trx, {
            adminId: resolvedAdminId,
            action: AUDIT_ACTIONS.AUTH_LOGOUT,
            entityType: 'admin',
            entityId: resolvedAdminId,
            changes: { revoke_all: Boolean(revokeAll) },
            ipAddress,
            requestId,
          });
        }
      });
    },

    async changePassword({ adminId, currentPassword, newPassword, ipAddress, requestId }) {
      if (currentPassword === newPassword) {
        throw new ValidationError('New password must be different from your current password');
      }

      const admin = await authRepo.findAdminById(db, adminId);
      if (!admin || !admin.is_active) {
        throw new AuthenticationError('Admin account not found or inactive');
      }

      const validCurrent = await verifyPassword(admin.password_hash, currentPassword);
      if (!validCurrent) {
        throw new AuthenticationError('Current password is incorrect');
      }

      const nextHash = await hashPassword(newPassword);

      await db.transaction(async (trx) => {
        await authRepo.updateAdminPassword(trx, admin.id, nextHash);
        await authRepo.revokeAllAdminTokens(trx, admin.id);
        await auditSvc.record(trx, {
          adminId: admin.id,
          action: AUDIT_ACTIONS.AUTH_PASSWORD_CHANGED,
          entityType: 'admin',
          entityId: admin.id,
          ipAddress,
          requestId,
        });
      });
    },

    async listSuperAdmins() {
      const rows = await authRepo.findAllAdmins(db);
      return rows.map(toAdminDTO);
    },

    async createSuperAdmin({ fullName, email, password, createdByAdminId, ipAddress, requestId }) {
      const passwordHash = await hashPassword(password);

      const created = await db.transaction(async (trx) => {
        const existing = await authRepo.findAdminByEmail(trx, email);
        if (existing) {
          throw new ConflictError('An admin account with this email already exists');
        }

        const admin = await authRepo.createAdmin(trx, {
          email,
          fullName,
          passwordHash,
          role: 'SUPER_ADMIN',
        });

        await auditSvc.record(trx, {
          adminId: createdByAdminId,
          action: AUDIT_ACTIONS.ADMIN_CREATED,
          entityType: 'admin',
          entityId: admin.id,
          changes: { email: admin.email, full_name: admin.full_name, role: admin.role },
          ipAddress,
          requestId,
        });

        return admin;
      });

      bloom.registerAdminEmail(created.email);
      return toAdminDTO(created);
    },

    async updateSuperAdminStatus({ targetAdminId, isActive, actingAdminId, ipAddress, requestId }) {
      if (targetAdminId === actingAdminId && !isActive) {
        throw new ConflictError('You cannot deactivate your own Super Admin account');
      }

      const updated = await db.transaction(async (trx) => {
        const target = await authRepo.findAdminById(trx, targetAdminId);
        if (!target) {
          throw new NotFoundError('Admin account not found');
        }

        const saved = await authRepo.updateAdminActiveStatus(trx, targetAdminId, isActive);
        if (!isActive) {
          await authRepo.revokeAllAdminTokens(trx, targetAdminId);
        }

        await auditSvc.record(trx, {
          adminId: actingAdminId,
          action: AUDIT_ACTIONS.ADMIN_STATUS_UPDATED,
          entityType: 'admin',
          entityId: targetAdminId,
          changes: { previous_active: Boolean(target.is_active), new_active: Boolean(isActive) },
          ipAddress,
          requestId,
        });

        return saved;
      });

      if (bloom.filters?.adminEmails?.ready) {
        if (updated.is_active) {
          bloom.registerAdminEmail(updated.email);
        } else {
          await bloom.rebuildAdmins(db);
        }
      }
      return toAdminDTO(updated);
    },
  };
}

export const authService = createAuthService();
