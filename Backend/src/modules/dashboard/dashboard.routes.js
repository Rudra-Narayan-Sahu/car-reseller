import { Router } from 'express';
import { authenticateAdmin } from '../../middlewares/authenticateAdmin.js';
import { authorizeRole } from '../../middlewares/authorizeRole.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createDashboardController } from './dashboard.controller.js';
import { dashboardService } from './dashboard.service.js';

export function createAdminDashboardRouter({
  dashboardSvc = dashboardService,
  authMiddleware = authenticateAdmin,
} = {}) {
  const router = Router();
  const controller = createDashboardController(dashboardSvc);

  router.get('/', authMiddleware, authorizeRole('SUPER_ADMIN'), asyncHandler(controller.getDashboard));

  return router;
}

export const adminDashboardRouter = createAdminDashboardRouter();
