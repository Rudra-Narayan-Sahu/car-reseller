import { env } from '../../config/env.js';
import { sendSuccess } from '../../utils/response.js';
import { authService as defaultAuthService } from './auth.service.js';

export const REFRESH_COOKIE_NAME = 'autoza_rt';

export function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.IS_PRODUCTION || env.COOKIE_SAME_SITE === 'none',
    sameSite: env.COOKIE_SAME_SITE,
    path: '/api/v1/admin/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

export function getClearRefreshCookieOptions() {
  const { maxAge: _ignored, ...rest } = getRefreshCookieOptions();
  return rest;
}

export function createAuthController(authSvc = defaultAuthService) {
  return {
    async login(req, res) {
      const { email, password } = req.validated.body;
      const result = await authSvc.login({
        email,
        password,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        requestId: req.requestId,
      });

      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());

      return sendSuccess(res, {
        data: {
          accessToken: result.accessToken,
          tokenType: 'Bearer',
          expiresIn: result.expiresIn,
          admin: result.admin,
        },
      });
    },

    async refresh(req, res) {
      const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
      const result = await authSvc.refresh({
        rawRefreshToken,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        requestId: req.requestId,
      });

      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());

      return sendSuccess(res, {
        data: {
          accessToken: result.accessToken,
          tokenType: 'Bearer',
          expiresIn: result.expiresIn,
          admin: result.admin,
        },
      });
    },

    async logout(req, res) {
      const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
      const revokeAll = Boolean(req.validated?.body?.revoke_all);

      await authSvc.logout({
        rawRefreshToken,
        adminId: req.admin?.id ?? null,
        revokeAll,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());

      return sendSuccess(res, {
        data: { loggedOut: true },
      });
    },

    async changePassword(req, res) {
      const { current_password: currentPassword, new_password: newPassword } = req.validated.body;

      await authSvc.changePassword({
        adminId: req.admin.id,
        currentPassword,
        newPassword,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());

      return sendSuccess(res, {
        data: { passwordChanged: true },
      });
    },

    async me(req, res) {
      return sendSuccess(res, {
        data: { admin: req.admin },
      });
    },

    async listAdmins(_req, res) {
      const admins = await authSvc.listSuperAdmins();
      return sendSuccess(res, { data: admins });
    },

    async createAdmin(req, res) {
      const { full_name: fullName, email, password } = req.validated.body;
      const created = await authSvc.createSuperAdmin({
        fullName,
        email,
        password,
        createdByAdminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { statusCode: 201, data: created });
    },

    async updateAdminStatus(req, res) {
      const { adminId } = req.validated.params;
      const { is_active: isActive } = req.validated.body;

      const updated = await authSvc.updateSuperAdminStatus({
        targetAdminId: adminId,
        isActive,
        actingAdminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: updated });
    },
  };
}

export const authController = createAuthController();
