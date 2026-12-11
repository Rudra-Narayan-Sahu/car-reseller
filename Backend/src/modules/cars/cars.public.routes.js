import { Router } from 'express';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createPublicCarsController } from './cars.public.controller.js';
import { publicCarsService } from './cars.public.service.js';
import {
  carIdOrSlugParamSchema,
  carIdParamSchema,
  featuredCarsQuerySchema,
  publicCarsQuerySchema,
  searchCarsQuerySchema,
  similarCarsQuerySchema,
} from './cars.schema.js';

export function createPublicCarsRouter({ carsSvc = publicCarsService } = {}) {
  const router = Router();
  const controller = createPublicCarsController(carsSvc);

  // Static sub-routes MUST precede /:carIdOrSlug
  router.get('/featured', validateRequest({ query: featuredCarsQuerySchema }), asyncHandler(controller.featured));
  router.get('/search', validateRequest({ query: searchCarsQuerySchema }), asyncHandler(controller.search));
  router.get('/', validateRequest({ query: publicCarsQuerySchema }), asyncHandler(controller.list));
  router.get(
    '/:carId/similar',
    validateRequest({ params: carIdParamSchema, query: similarCarsQuerySchema }),
    asyncHandler(controller.similar)
  );
  router.get(
    '/:carIdOrSlug',
    validateRequest({ params: carIdOrSlugParamSchema }),
    asyncHandler(controller.detail)
  );

  return router;
}

export const publicCarsRouter = createPublicCarsRouter();
