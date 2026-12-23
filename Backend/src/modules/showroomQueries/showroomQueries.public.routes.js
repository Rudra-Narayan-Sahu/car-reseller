import { Router } from 'express';
import { inquiryLimiter } from '../../middlewares/rateLimiters.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createShowroomQueriesController } from './showroomQueries.controller.js';
import { createShowroomQuerySchema } from './showroomQueries.schema.js';
import { showroomQueriesService } from './showroomQueries.service.js';

export function createPublicShowroomQueriesRouter({
  queriesSvc = showroomQueriesService,
  limiter = inquiryLimiter,
} = {}) {
  const router = Router();
  const controller = createShowroomQueriesController(queriesSvc);

  router.post(
    '/',
    limiter,
    validateRequest({ body: createShowroomQuerySchema }),
    asyncHandler(controller.submitPublicQuery)
  );

  return router;
}

export const publicShowroomQueriesRouter = createPublicShowroomQueriesRouter();
