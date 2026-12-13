import { Router } from 'express';
import { authenticateAdmin } from '../../middlewares/authenticateAdmin.js';
import { authorizeRole } from '../../middlewares/authorizeRole.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createAuthController } from './auth.controller.js';
import { adminIdParamSchema, createSuperAdminSchema, updateAdminStatusSchema } from './auth.schema.js';
import { authService } from './auth.service.js';

export function createAdminsRouter({
  authSvc = authService,
  authMiddleware = authenticateAdmin,
} = {}) {
  const router = Router();
  const controller = createAuthController(authSvc);

  router.use(authMiddleware, authorizeRole('SUPER_ADMIN'));

  router.get('/', asyncHandler(controller.listAdmins));
  router.post('/', validateRequest({ body: createSuperAdminSchema }), asyncHandler(controller.createAdmin));
  router.patch(
    '/:adminId/status',
    validateRequest({ params: adminIdParamSchema, body: updateAdminStatusSchema }),
    asyncHandler(controller.updateAdminStatus)
  );

  return router;
}

export const adminsRouter = createAdminsRouter();
