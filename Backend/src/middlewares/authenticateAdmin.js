import { jwtVerify } from 'jose';
import { db } from '../config/database.js';
import { env } from '../config/env.js';
import { AuthenticationError } from '../errors/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const JWT_SECRET_BYTES = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export function createAuthenticateAdmin({
  findAdminById = (id) =>
    db('admins').select('id', 'email', 'full_name', 'role', 'is_active', 'password_changed_at').where({ id }).first(),
} = {}) {
  return asyncHandler(async (req, _res, next) => {
    const authHeader = req.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Missing or malformed Authorization header');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AuthenticationError('Access token is required');
    }

    const { payload } = await jwtVerify(token, JWT_SECRET_BYTES, {
      algorithms: ['HS256'],
      issuer: 'autoza-api',
      audience: 'autoza-admin',
    });

    if (payload.type !== 'access' || !payload.sub) {
      throw new AuthenticationError('Invalid access token claims');
    }

    const adminId = Number(payload.sub);
    if (!Number.isInteger(adminId) || adminId <= 0) {
      throw new AuthenticationError('Invalid access token subject');
    }

    const admin = await findAdminById(adminId);
    if (!admin || !admin.is_active) {
      throw new AuthenticationError('Admin account is inactive or no longer exists');
    }

    // Invalidate tokens issued prior to a password change (millisecond-accurate via pwdAt, with iat fallback)
    if (admin.password_changed_at) {
      const changedAtMs = new Date(admin.password_changed_at).getTime();
      if (typeof payload.pwdAt === 'number') {
        if (payload.pwdAt < changedAtMs) {
          throw new AuthenticationError('Session expired due to password change');
        }
      } else if (payload.iat) {
        const changedAtSeconds = Math.floor(changedAtMs / 1000);
        if (payload.iat < changedAtSeconds) {
          throw new AuthenticationError('Session expired due to password change');
        }
      }
    }

    req.admin = {
      id: admin.id,
      email: admin.email,
      fullName: admin.full_name,
      role: admin.role,
    };

    next();
  });
}

export const authenticateAdmin = createAuthenticateAdmin();
