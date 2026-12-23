import { Router } from 'express';
import { authenticateAdmin } from '../../middlewares/authenticateAdmin.js';
import { authorizeRole } from '../../middlewares/authorizeRole.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createAdminCarsController } from './cars.admin.controller.js';
import { adminCarsService } from './cars.admin.service.js';
import {
  adminCarsQuerySchema,
  carIdParamSchema,
  createCarSchema,
  updateCarDiscountSchema,
  updateCarSchema,
  updateCarStatusSchema,
} from './cars.schema.js';

export function createAdminCarsRouter({
  carsSvc = adminCarsService,
  authMiddleware = authenticateAdmin,
} = {}) {
  const router = Router();
  const controller = createAdminCarsController(carsSvc);

  router.use(authMiddleware, authorizeRole('SUPER_ADMIN'));

  router.post('/', validateRequest({ body: createCarSchema }), asyncHandler(controller.create));
  router.get('/', validateRequest({ query: adminCarsQuerySchema }), asyncHandler(controller.list));
  router.get('/:carId', validateRequest({ params: carIdParamSchema }), asyncHandler(controller.getById));
  router.put(
    '/:carId',
    validateRequest({ params: carIdParamSchema, body: updateCarSchema }),
    asyncHandler(controller.update)
  );
  router.patch(
    '/:carId/status',
    validateRequest({ params: carIdParamSchema, body: updateCarStatusSchema }),
    asyncHandler(controller.updateStatus)
  );
  router.patch(
    '/:carId/discount',
    validateRequest({ params: carIdParamSchema, body: updateCarDiscountSchema }),
    asyncHandler(controller.updateDiscount)
  );
  router.delete(
    '/:carId/discount',
    validateRequest({ params: carIdParamSchema }),
    asyncHandler(controller.removeDiscount)
  );
  router.delete('/:carId', validateRequest({ params: carIdParamSchema }), asyncHandler(controller.remove));

  return router;
}

export const adminCarsRouter = createAdminCarsRouter();
