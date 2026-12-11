import { Router } from 'express';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createCatalogController } from './catalog.controller.js';
import { brandsQuerySchema } from './catalog.schema.js';
import { catalogService } from './catalog.service.js';

export function createCatalogRouter({ catalogSvc = catalogService } = {}) {
  const router = Router();
  const controller = createCatalogController(catalogSvc);

  router.get('/categories', asyncHandler(controller.listCategories));
  router.get('/brands', validateRequest({ query: brandsQuerySchema }), asyncHandler(controller.listBrands));
  router.get('/filters/metadata', asyncHandler(controller.getFiltersMetadata));

  return router;
}

export const catalogRouter = createCatalogRouter();
