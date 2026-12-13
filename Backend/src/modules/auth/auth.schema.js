import { z } from 'zod';

const strongPasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128)
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9]/, 'Password must include at least one number');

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
  new_password: strongPasswordSchema,
});

export const createSuperAdminSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').max(255).transform((v) => v.toLowerCase()),
  password: strongPasswordSchema,
});

export const adminIdParamSchema = z.object({
  adminId: z.coerce.number().int().positive(),
});

export const updateAdminStatusSchema = z.object({
  is_active: z.boolean(),
});

export function toAdminDTO(admin) {
  if (!admin) return null;
  return {
    id: admin.id,
    email: admin.email,
    fullName: admin.full_name ?? admin.fullName,
    role: admin.role,
    isActive: admin.is_active !== undefined ? Boolean(admin.is_active) : true,
    lastLoginAt: admin.last_login_at ?? null,
    createdAt: admin.created_at ?? null,
  };
}
