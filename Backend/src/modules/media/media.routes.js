import { Router } from 'express';
import { authenticateAdmin } from '../../middlewares/authenticateAdmin.js';
import { authorizeRole } from '../../middlewares/authorizeRole.js';
import { parseCarImageMultipart, validateUploadedImages } from '../../middlewares/uploadMiddleware.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createMediaController } from './media.controller.js';
import {
  carIdParamSchema,
  carImageParamsSchema,
  imageIdParamSchema,
  uploadImagesBodySchema,
} from './media.schema.js';
import { mediaService } from './media.service.js';

export function createAdminMediaRouter({
  mediaSvc = mediaService,
  authMiddleware = authenticateAdmin,
} = {}) {
  const router = Router();
  const controller = createMediaController(mediaSvc);

  router.use(authMiddleware, authorizeRole('SUPER_ADMIN'));

  router.post(
    '/cars/:carId/images',
    validateRequest({ params: carIdParamSchema }),
    parseCarImageMultipart,
    validateUploadedImages,
    validateRequest({ body: uploadImagesBodySchema }),
    asyncHandler(controller.uploadCarImages)
  );

  router.patch(
    '/cars/:carId/images/:imageId/primary',
    validateRequest({ params: carImageParamsSchema }),
    asyncHandler(controller.setPrimary)
  );

  router.delete(
    '/images/:imageId',
    validateRequest({ params: imageIdParamSchema }),
    asyncHandler(controller.remove)
  );

  return router;
}

export const adminMediaRouter = createAdminMediaRouter();
