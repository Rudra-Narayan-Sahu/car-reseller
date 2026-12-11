import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(255).transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Password is required').max(128),
});

export const logoutSchema = z
  .object({
    revoke_all: z.boolean().optional().default(false),
  })
  .optional()
  .default({ revoke_all: false });

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required').max(128),
  new_password: z
    .string()
    .min(12, 'New password must be at least 12 characters')
    .max(128)
    .regex(/[A-Z]/, 'New password must include at least one uppercase letter')
    .regex(/[a-z]/, 'New password must include at least one lowercase letter')
    .regex(/[0-9]/, 'New password must include at least one number'),
});

export function toAdminDTO(admin) {
  if (!admin) return null;
  return {
    id: admin.id,
    email: admin.email,
    fullName: admin.full_name ?? admin.fullName,
    role: admin.role,
    lastLoginAt: admin.last_login_at ?? null,
  };
}
