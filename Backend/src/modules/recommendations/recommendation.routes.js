import { Router } from 'express';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createRecommendationController } from './recommendation.controller.js';
import { recommendationsQuerySchema } from './recommendation.schema.js';
import { recommendationService } from './recommendation.service.js';

export function createRecommendationRouter({ recSvc = recommendationService } = {}) {
  const router = Router();
  const controller = createRecommendationController(recSvc);

  router.get('/', validateRequest({ query: recommendationsQuerySchema }), asyncHandler(controller.recommend));

  return router;
}

export const recommendationRouter = createRecommendationRouter();
