import { closeDatabaseConnection, db } from '../src/config/database.js';
import { AUDIT_ACTIONS, auditService } from '../src/modules/audit/audit.service.js';
import { authRepository } from '../src/modules/auth/auth.repository.js';
import { hashPassword } from '../src/modules/auth/auth.service.js';
import { changePasswordSchema } from '../src/modules/auth/auth.schema.js';

async function main() {
  const email = process.env.ADMIN_RESET_EMAIL?.trim().toLowerCase();
  const newPassword = process.env.ADMIN_RESET_PASSWORD;
  const fullName = process.env.ADMIN_RESET_NAME?.trim() || 'Autoza Super Admin';

  if (!email || !newPassword) {
    throw new Error('Set ADMIN_RESET_EMAIL and ADMIN_RESET_PASSWORD in your shell before running this script.');
  }

  // Validate password complexity consistently with API rules
  changePasswordSchema.shape.new_password.parse(newPassword);

  const passwordHash = await hashPassword(newPassword);

  await db.transaction(async (trx) => {
    const existing = await authRepository.findAdminByEmail(trx, email);

    if (!existing) {
      const [insertedId] = await trx('admins').insert({
        email,
        full_name: fullName,
        password_hash: passwordHash,
        role: 'SUPER_ADMIN',
        is_active: true,
      });
      await auditService.record(trx, {
        adminId: insertedId,
        action: AUDIT_ACTIONS.AUTH_CLI_PASSWORD_RESET,
        entityType: 'admin',
        entityId: insertedId,
        changes: { created: true },
      });
      console.log(`Created Super Admin account for ${email}`);
      return;
    }

    await authRepository.updateAdminPassword(trx, existing.id, passwordHash);
    await authRepository.revokeAllAdminTokens(trx, existing.id);
    await auditService.record(trx, {
      adminId: existing.id,
      action: AUDIT_ACTIONS.AUTH_CLI_PASSWORD_RESET,
      entityType: 'admin',
      entityId: existing.id,
      changes: { created: false, unlocked: true, sessions_revoked: true },
    });
    console.log(`Password reset, lockout cleared, and active sessions revoked for ${email}`);
  });
}

main()
  .catch((err) => {
    console.error('Admin password reset failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabaseConnection();
  });
