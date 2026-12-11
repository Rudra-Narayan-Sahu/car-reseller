import { Router } from 'express';
import { authenticateAdmin } from '../../middlewares/authenticateAdmin.js';
import { authorizeRole } from '../../middlewares/authorizeRole.js';
import { csrfOriginGuard } from '../../middlewares/csrfOriginGuard.js';
import { authLoginLimiter } from '../../middlewares/rateLimiters.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createAuthController } from './auth.controller.js';
import { changePasswordSchema, loginSchema, logoutSchema } from './auth.schema.js';
import { authService } from './auth.service.js';

export function createAuthRouter({
  authSvc = authService,
  authMiddleware = authenticateAdmin,
  loginLimiter = authLoginLimiter,
} = {}) {
  const router = Router();
  const controller = createAuthController(authSvc);

  router.post('/login', loginLimiter, validateRequest({ body: loginSchema }), asyncHandler(controller.login));
  router.post('/refresh', csrfOriginGuard, asyncHandler(controller.refresh));
  router.post(
    '/logout',
    csrfOriginGuard,
    validateRequest({ body: logoutSchema }),
    asyncHandler(controller.logout)
  );
  router.post(
    '/change-password',
    authMiddleware,
    authorizeRole('SUPER_ADMIN'),
    validateRequest({ body: changePasswordSchema }),
    asyncHandler(controller.changePassword)
  );
  router.get('/me', authMiddleware, authorizeRole('SUPER_ADMIN'), asyncHandler(controller.me));

  return router;
}

export const authRouter = createAuthRouter();
