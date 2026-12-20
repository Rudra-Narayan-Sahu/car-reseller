import { Router } from 'express';
import { authenticateAdmin } from '../../middlewares/authenticateAdmin.js';
import { authorizeRole } from '../../middlewares/authorizeRole.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createAuditController } from './audit.controller.js';
import { adminLogsQuerySchema } from './audit.schema.js';
import { auditService } from './audit.service.js';

export function createAdminLogsRouter({
  auditSvc = auditService,
  authMiddleware = authenticateAdmin,
} = {}) {
  const router = Router();
  const controller = createAuditController(auditSvc);

  router.get(
    '/',
    authMiddleware,
    authorizeRole('SUPER_ADMIN'),
    validateRequest({ query: adminLogsQuerySchema }),
    asyncHandler(controller.listLogs)
  );

  return router;
}

export const adminLogsRouter = createAdminLogsRouter();
