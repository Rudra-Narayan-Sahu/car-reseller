import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createHomeController } from './home.controller.js';
import { homeService } from './home.service.js';

export function createHomeRouter({ homeSvc = homeService } = {}) {
  const router = Router();
  const controller = createHomeController(homeSvc);

  router.get('/', asyncHandler(controller.index));

  return router;
}

export const homeRouter = createHomeRouter();
