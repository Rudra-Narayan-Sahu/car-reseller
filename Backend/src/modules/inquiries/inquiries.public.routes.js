import { Router } from 'express';
import { inquiryLimiter } from '../../middlewares/rateLimiters.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createInquiriesController } from './inquiries.controller.js';
import { createWhatsappInquirySchema } from './inquiries.schema.js';
import { inquiriesService } from './inquiries.service.js';

export function createPublicInquiriesRouter({
  inquiriesSvc = inquiriesService,
  limiter = inquiryLimiter,
} = {}) {
  const router = Router();
  const controller = createInquiriesController(inquiriesSvc);

  router.post(
    '/whatsapp',
    limiter,
    validateRequest({ body: createWhatsappInquirySchema }),
    asyncHandler(controller.createWhatsappInquiry)
  );

  return router;
}

export const publicInquiriesRouter = createPublicInquiriesRouter();
