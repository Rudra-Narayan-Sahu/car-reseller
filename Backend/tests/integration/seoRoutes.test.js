import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { CacheManager } from '../../src/cache/cacheManager.js';
import { createPublicCarsService } from '../../src/modules/cars/cars.public.service.js';
import { createSeoRouter } from '../../src/modules/seo/seo.routes.js';
import { createSeoService } from '../../src/modules/seo/seo.service.js';

function createSeoTestHarness() {
  let dbSitemapCalls = 0;
  const store = new Map();
  const cache = new CacheManager({
    redis: {
      async get(key) {
        return store.has(key) ? store.get(key) : null;
      },
      async set(key, val) {
        store.set(key, val);
        return 'OK';
      },
    },
    readyCheck: () => true,
    logger: { warn: () => {}, error: () => {} },
  });

  const sampleCars = [
    {
      id: 101,
      slug: '2023-hyundai-creta-sx-abc123',
      name: '2023 Hyundai Creta SX 1.5 IVT',
      model: 'Creta',
      variant: 'SX 1.5 IVT',
      brand_id: 1,
      brand_name: 'Hyundai',
      brand_slug: 'hyundai',
      category_id: 1,
      category_name: 'SUV',
      category_slug: 'suv',
      fuel_type_id: 1,
      fuel_type_code: 'PETROL',
      fuel_type_name: 'Petrol',
      transmission_type_id: 2,
      transmission_type_code: 'AUTOMATIC',
      transmission_type_name: 'Automatic',
      manufacturing_year: 2023,
      kilometers_driven: 24500,
      selling_price: '1425000.00',
      original_price: null,
      discount_amount: '0.00',
      discount_percent: '0.00',
      is_negotiable: true,
      publication_status: 'PUBLISHED',
      availability_status: 'AVAILABLE',
      is_featured: true,
      ownership_count: 1,
      description: 'Clean single-owner Creta <script>alert(1)</script>',
      published_at: '2026-12-10T10:00:00.000Z',
      updated_at: '2026-12-15T12:30:00.000Z',
      primary_image: {
        image_url: 'https://res.cloudinary.com/demo/image/upload/v1/autoza/cars/101/front.jpg',
        width: 1200,
        height: 750,
      },
      images: [
        {
          id: 1,
          image_url: 'https://res.cloudinary.com/demo/image/upload/v1/autoza/cars/101/front.jpg',
          width: 1200,
          height: 750,
          is_primary: true,
          display_order: 0,
        },
      ],
    },
  ];

  const carsRepo = {
    async findPublishedCarsForSitemap() {
      dbSitemapCalls += 1;
      return sampleCars;
    },
    async findPublicCars() {
      return { rows: sampleCars, total: sampleCars.length };
    },
    async findPublicCarByIdOrSlug(_ex, idOrSlug) {
      const normalized = String(idOrSlug).trim().toLowerCase();
      return (
        sampleCars.find(
          (c) => String(c.id) === normalized || c.slug.toLowerCase() === normalized
        ) || null
      );
    },
  };

  const bloom = {
    mightContainBrand: () => true,
    mightContainCategory: () => true,
    mightContainCar: () => true,
    ensureCarsNamespaceFresh: () => {},
  };

  const publicCarsSvc = createPublicCarsService({
    db: {},
    carsRepo,
    cache,
    bloom,
  });

  const seoSvc = createSeoService({
    db: {},
    carsRepo,
    publicCarsSvc,
    cache,
    siteUrl: 'https://www.mahaveermotorspandrabbsr.com',
  });

  const app = createApp({
    seoRouter: createSeoRouter({ seoSvc }),
  });

  return { app, getDbSitemapCalls: () => dbSitemapCalls };
}

describe('Technical SEO Endpoints (sitemap.xml, robots.txt, /seo/render)', () => {
  it('serves a valid cached sitemap.xml containing static pages and published cars', async () => {
    const { app, getDbSitemapCalls } = createSeoTestHarness();

    const first = await request(app).get('/sitemap.xml').expect(200);
    expect(first.headers['content-type']).toMatch(/application\/xml/);
    expect(first.text).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(first.text).toContain('<loc>https://www.mahaveermotorspandrabbsr.com/</loc>');
    expect(first.text).toContain('<loc>https://www.mahaveermotorspandrabbsr.com/cars</loc>');
    expect(first.text).toContain('<loc>https://www.mahaveermotorspandrabbsr.com/faq</loc>');
    expect(first.text).toContain(
      '<loc>https://www.mahaveermotorspandrabbsr.com/cars/2023-hyundai-creta-sx-abc123</loc>'
    );
    expect(getDbSitemapCalls()).toBe(1);

    const second = await request(app).get('/sitemap.xml').expect(200);
    expect(second.text).toBe(first.text);
    expect(getDbSitemapCalls()).toBe(1);
  });

  it('serves crawler-friendly /robots.txt on the API origin', async () => {
    const { app } = createSeoTestHarness();
    const res = await request(app).get('/robots.txt').expect(200);
    expect(res.headers['content-type']).toMatch(/text\/plain/);
    expect(res.text).toContain('Allow: /sitemap.xml');
    expect(res.text).toContain('Disallow: /api/');
  });

  it('pre-renders dynamic car detail HTML with canonical slug, Cloudinary OG image, XSS-safe JSON-LD, and real 404s', async () => {
    const { app } = createSeoTestHarness();

    const carRes = await request(app).get('/seo/render?path=/cars/101').expect(200);
    expect(carRes.headers['content-type']).toMatch(/text\/html/);
    expect(carRes.text).toContain(
      '<link rel="canonical" href="https://www.mahaveermotorspandrabbsr.com/cars/2023-hyundai-creta-sx-abc123" />'
    );
    expect(carRes.text).toContain(
      '<meta property="og:image" content="https://res.cloudinary.com/demo/image/upload/v1/autoza/cars/101/front.jpg" />'
    );
    expect(carRes.text).toContain('"@type":["Vehicle","Product"]');
    expect(carRes.text).not.toContain('<script>alert(1)</script>');

    const faqRes = await request(app).get('/seo/render?path=/faq').expect(200);
    expect(faqRes.text).toContain('"@type":"FAQPage"');

    const missingCarRes = await request(app).get('/seo/render?path=/cars/nonexistent-car').expect(404);
    expect(missingCarRes.text).toContain('<meta name="robots" content="noindex, nofollow" />');

    const unknownRouteRes = await request(app).get('/seo/render?path=/unknown-route-xyz').expect(404);
    expect(unknownRouteRes.text).toContain('<meta name="robots" content="noindex, nofollow" />');
  });
});
