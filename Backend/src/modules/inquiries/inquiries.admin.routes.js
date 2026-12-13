import { Router } from 'express';
import { authenticateAdmin } from '../../middlewares/authenticateAdmin.js';
import { authorizeRole } from '../../middlewares/authorizeRole.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createInquiriesController } from './inquiries.controller.js';
import { adminInquiriesQuerySchema } from './inquiries.schema.js';
import { inquiriesService } from './inquiries.service.js';

export function createAdminInquiriesRouter({
  inquiriesSvc = inquiriesService,
  authMiddleware = authenticateAdmin,
} = {}) {
  const router = Router();
  const controller = createInquiriesController(inquiriesSvc);

  router.get(
    '/',
    authMiddleware,
    authorizeRole('SUPER_ADMIN'),
    validateRequest({ query: adminInquiriesQuerySchema }),
    asyncHandler(controller.listAdminInquiries)
  );

  return router;
}

export const adminInquiriesRouter = createAdminInquiriesRouter();
