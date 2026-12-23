import { Router } from 'express';
import { authenticateAdmin } from '../../middlewares/authenticateAdmin.js';
import { authorizeRole } from '../../middlewares/authorizeRole.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createShowroomQueriesController } from './showroomQueries.controller.js';
import {
  adminShowroomQueriesQuerySchema,
  showroomQueryIdParamSchema,
  updateShowroomQueryStatusSchema,
} from './showroomQueries.schema.js';
import { showroomQueriesService } from './showroomQueries.service.js';

export function createAdminShowroomQueriesRouter({
  queriesSvc = showroomQueriesService,
  authMiddleware = authenticateAdmin,
} = {}) {
  const router = Router();
  const controller = createShowroomQueriesController(queriesSvc);

  router.get(
    '/',
    authMiddleware,
    authorizeRole('SUPER_ADMIN'),
    validateRequest({ query: adminShowroomQueriesQuerySchema }),
    asyncHandler(controller.listAdminQueries)
  );

  router.patch(
    '/:queryId/status',
    authMiddleware,
    authorizeRole('SUPER_ADMIN'),
    validateRequest({
      params: showroomQueryIdParamSchema,
      body: updateShowroomQueryStatusSchema,
    }),
    asyncHandler(controller.updateAdminQueryStatus)
  );

  return router;
}

export const adminShowroomQueriesRouter = createAdminShowroomQueriesRouter();
