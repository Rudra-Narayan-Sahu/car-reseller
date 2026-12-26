import { seoService as defaultSeoService } from './seo.service.js';

export function createSeoController(service = defaultSeoService) {
  return {
    async sitemap(_req, res) {
      const xml = await service.getSitemapXml();
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
      return res.status(200).send(xml);
    },

    async render(req, res) {
      const requestedPath = typeof req.query?.path === 'string' ? req.query.path : '/';
      const { statusCode, html } = await service.renderPageHtml(requestedPath);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
      return res.status(statusCode).send(html);
    },
  };
}

export const seoController = createSeoController();
