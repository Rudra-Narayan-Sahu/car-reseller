import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { createSeoController } from './seo.controller.js';
import { seoService } from './seo.service.js';

export function createSeoRouter({ seoSvc = seoService } = {}) {
  const router = Router();
  const controller = createSeoController(seoSvc);

  router.get('/sitemap.xml', asyncHandler(controller.sitemap));
  router.get('/seo/render', asyncHandler(controller.render));
  router.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res
      .status(200)
      .send('User-agent: *\nAllow: /sitemap.xml\nAllow: /seo/\nDisallow: /api/\n');
  });

  return router;
}

export const seoRouter = createSeoRouter();
