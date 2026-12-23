import { db } from '../../config/database.js';

export const authRepository = {
  async findAdminByEmail(executor = db, email) {
    return executor('admins').where({ email }).first();
  },

  async findAdminById(executor = db, adminId) {
    return executor('admins').where({ id: adminId }).first();
  },

  async findAdminByIdForUpdate(trx, adminId) {
    return trx('admins').where({ id: adminId }).forUpdate().first();
  },

  async findAllAdmins(executor = db) {
    return executor('admins')
      .select('id', 'email', 'full_name', 'role', 'is_active', 'last_login_at', 'created_at')
      .orderBy('created_at', 'asc')
      .orderBy('id', 'asc');
  },

  async findActiveAdminEmails(executor = db) {
    return executor('admins').select('email').where({ is_active: true });
  },

  async createAdmin(trx, { email, fullName, passwordHash, role = 'SUPER_ADMIN' }) {
    const [insertedId] = await trx('admins').insert({
      email,
      full_name: fullName,
      password_hash: passwordHash,
      role,
      is_active: true,
    });
    return trx('admins')
      .select('id', 'email', 'full_name', 'role', 'is_active', 'last_login_at', 'created_at')
      .where({ id: insertedId })
      .first();
  },

  async updateAdminActiveStatus(trx, adminId, isActive) {
    await trx('admins').where({ id: adminId }).update({ is_active: isActive });
    return trx('admins')
      .select('id', 'email', 'full_name', 'role', 'is_active', 'last_login_at', 'created_at')
      .where({ id: adminId })
      .first();
  },

  async updateLoginFailure(executor = db, adminId, { failedAttempts, lockedUntil }) {
    return executor('admins').where({ id: adminId }).update({
      failed_login_attempts: failedAttempts,
      locked_until: lockedUntil,
    });
  },

  async markLoginSuccess(trx, adminId) {
    return trx('admins').where({ id: adminId }).update({
      failed_login_attempts: 0,
      locked_until: null,
      last_login_at: trx.fn.now(3),
    });
  },

  async insertRefreshToken(executor, { adminId, tokenHash, tokenFamilyId, userAgent, ipAddress, expiresAt }) {
    const [insertedId] = await executor('admin_refresh_tokens').insert({
      admin_id: adminId,
      token_hash: tokenHash,
      token_family_id: tokenFamilyId,
      user_agent: userAgent ? String(userAgent).slice(0, 512) : null,
      ip_address: ipAddress ? String(ipAddress).slice(0, 45) : null,
      expires_at: expiresAt,
    });
    return insertedId;
  },

  async findRefreshTokenByHashForUpdate(trx, tokenHash) {
    return trx('admin_refresh_tokens').where({ token_hash: tokenHash }).forUpdate().first();
  },

  async findRefreshTokenByHash(executor, tokenHash) {
    return executor('admin_refresh_tokens').where({ token_hash: tokenHash }).first();
  },

  async revokeRefreshToken(trx, tokenId, { replacedByTokenId = null } = {}) {
    return trx('admin_refresh_tokens').where({ id: tokenId }).update({
      revoked_at: trx.fn.now(3),
      replaced_by_token_id: replacedByTokenId,
    });
  },

  async revokeTokenFamily(executor, familyId) {
    return executor('admin_refresh_tokens')
      .where({ token_family_id: familyId })
      .whereNull('revoked_at')
      .update({ revoked_at: executor.fn.now(3) });
  },

  async revokeAllAdminTokens(executor, adminId) {
    return executor('admin_refresh_tokens')
      .where({ admin_id: adminId })
      .whereNull('revoked_at')
      .update({ revoked_at: executor.fn.now(3) });
  },

  async updateAdminPassword(trx, adminId, passwordHash) {
    return trx('admins').where({ id: adminId }).update({
      password_hash: passwordHash,
      password_changed_at: trx.fn.now(3),
      failed_login_attempts: 0,
      locked_until: null,
    });
  },
};
