import { CACHE_NAMESPACES, CACHE_TTLS, cacheKeys } from '../../cache/cacheKeys.js';
import { cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { env } from '../../config/env.js';
import { carsRepository as defaultCarsRepository } from '../cars/cars.repository.js';
import { publicCarsService as defaultPublicCarsService } from '../cars/cars.public.service.js';

const SHOWROOM_META = Object.freeze({
  brandName: 'M/S MAHAVEER MOTORS',
  legalName: 'M/S Mahaveer Motors',
  proprietor: 'Jilu Prusty',
  streetAddress: 'New Cuttack Puri Bypass, Pandara',
  city: 'Bhubaneswar',
  region: 'Odisha',
  postalCode: '751010',
  country: 'IN',
  fullAddress: 'New Cuttack Puri Bypass, Pandara, Bhubaneswar - 751010, Odisha',
  phones: ['+917751899701', '+918249260969'],
  email: 'dkprusty40989@gmail.com',
  mapUrl: 'https://maps.app.goo.gl/vHZ2voarevsmXBYz5',
  socialUrls: [
    'https://www.instagram.com/motor.mahaveer/',
    'https://www.facebook.com/share/1CDoM2gW8L/',
  ],
});

const FAQ_ENTRIES = Object.freeze([
  {
    q: 'How are pre-owned vehicles inspected at M/S Mahaveer Motors?',
    a: 'Every vehicle listed in M/S Mahaveer Motors goes through a 200-point physical, mechanical, electrical, and chassis check along with odometer verification and RC/service history review before going live on our catalog.',
  },
  {
    q: 'Does M/S Mahaveer Motors offer car re-finance or EMI options?',
    a: 'Yes. We provide re-finance assistance on eligible pre-owned cars (with financing support up to 85% depending on borrower eligibility and model year). You can estimate monthly EMIs on any vehicle page and connect on WhatsApp for exact terms.',
  },
  {
    q: 'Can I sell or exchange my existing car at M/S Mahaveer Motors?',
    a: 'Yes. As a complete unit of old car sale and purchase in Pandara, Bhubaneswar, we inspect your car for fair valuation, instant purchase, or seamless upgrade exchange toward another certified vehicle in our inventory.',
  },
  {
    q: 'How are RC transfer, NOC, and insurance paperwork handled?',
    a: 'Our team guides you through complete RTO ownership transfer, RC documentation, NOC clearances where applicable, and insurance transfer or renewal so your vehicle handover is clean and legally transparent.',
  },
  {
    q: 'Can I test-drive or enquire about a car without creating an account?',
    a: 'Yes. No registration is needed. Browse available cars with verified specifications, compare shortlisted vehicles side by side, and click WhatsApp on any listing to reach Proprietor Jilu Prusty’s team directly to schedule a test drive at our Pandara hub.',
  },
  {
    q: 'What Car Spa, polish, and service facilities are available?',
    a: 'Alongside pre-owned car sales, M/S Mahaveer Motors offers specialized Car Spa cleaning, exterior rubbing and polish, interior sanitization, and routine vehicle servicing at New Cuttack Puri Bypass, Pandara, Bhubaneswar.',
  },
]);

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function formatInrPlain(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value ?? '');
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(num)}`;
}

function formatKmPlain(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '';
  return `${new Intl.NumberFormat('en-IN').format(num)} km`;
}

function buildLocalBusinessSchema(siteUrl) {
  return {
    '@type': 'AutoDealer',
    '@id': `${siteUrl}/#autodealer`,
    name: SHOWROOM_META.brandName,
    url: siteUrl,
    image: `${siteUrl}/images/brand/mahaveer-card.jpg`,
    logo: `${siteUrl}/images/brand/mm-logo.jpg`,
    telephone: SHOWROOM_META.phones[0],
    email: SHOWROOM_META.email,
    founder: {
      '@type': 'Person',
      name: SHOWROOM_META.proprietor,
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: SHOWROOM_META.streetAddress,
      addressLocality: SHOWROOM_META.city,
      addressRegion: SHOWROOM_META.region,
      postalCode: SHOWROOM_META.postalCode,
      addressCountry: SHOWROOM_META.country,
    },
    areaServed: ['Bhubaneswar', 'Cuttack', 'Odisha'],
    hasMap: SHOWROOM_META.mapUrl,
    sameAs: SHOWROOM_META.socialUrls,
  };
}

function buildBreadcrumbSchema(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function buildHtmlDocument({
  siteUrl,
  title,
  description,
  canonicalUrl,
  robots = 'index, follow',
  ogType = 'website',
  ogImage,
  jsonLd = null,
  heading,
  lead,
  bodyHtml = '',
}) {
  const safeImage = ogImage || `${siteUrl}/images/brand/mahaveer-card.jpg`;
  const schemaTag = jsonLd
    ? `<script type="application/ld+json">${serializeJsonLd(jsonLd)}</script>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="${escapeHtml(robots)}" />
  ${canonicalUrl ? `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />` : ''}
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:site_name" content="${escapeHtml(SHOWROOM_META.brandName)}" />
  <meta property="og:locale" content="en_IN" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  ${canonicalUrl ? `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />` : ''}
  <meta property="og:image" content="${escapeHtml(safeImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(safeImage)}" />
  ${schemaTag}
</head>
<body>
  <header>
    <p><strong>${escapeHtml(SHOWROOM_META.brandName)}</strong> — Old Car Sale &amp; Purchase • Pandara, Bhubaneswar</p>
    <nav aria-label="Main navigation">
      <a href="${escapeHtml(siteUrl)}/">Home</a> |
      <a href="${escapeHtml(siteUrl)}/cars">Buy Cars</a> |
      <a href="${escapeHtml(siteUrl)}/about">About Us</a> |
      <a href="${escapeHtml(siteUrl)}/faq">FAQ</a> |
      <a href="${escapeHtml(siteUrl)}/privacy">Trust &amp; Privacy</a>
    </nav>
  </header>
  <main>
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(lead)}</p>
    ${bodyHtml}
  </main>
  <footer>
    <p>${escapeHtml(SHOWROOM_META.fullAddress)} | ${escapeHtml(SHOWROOM_META.phones[0])} / ${escapeHtml(SHOWROOM_META.phones[1])}</p>
  </footer>
</body>
</html>`;
}

export function createSeoService({
  db = defaultDb,
  carsRepo = defaultCarsRepository,
  publicCarsSvc = defaultPublicCarsService,
  cache = defaultCacheManager,
  siteUrl = env.PUBLIC_SITE_URL,
} = {}) {
  const normalizedSiteUrl = String(siteUrl || 'https://www.mahaveermotorspandrabbsr.com').replace(/\/+$/, '');

  return {
    async getSitemapXml() {
      const carsNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS);
      const cacheKey = carsNs ? cacheKeys.sitemap(carsNs) : null;

      const { value: xml } = await cache.getOrSet(cacheKey, CACHE_TTLS.SITEMAP, async () => {
        const cars = await carsRepo.findPublishedCarsForSitemap(db);
        const nowIso = new Date().toISOString();

        const staticRoutes = [
          { path: '/', changefreq: 'daily', priority: '1.0', lastmod: nowIso },
          { path: '/cars', changefreq: 'hourly', priority: '0.9', lastmod: nowIso },
          { path: '/about', changefreq: 'monthly', priority: '0.7', lastmod: nowIso },
          { path: '/faq', changefreq: 'monthly', priority: '0.7', lastmod: nowIso },
          { path: '/privacy', changefreq: 'yearly', priority: '0.3', lastmod: nowIso },
        ];

        const urlEntries = [
          ...staticRoutes.map((route) => {
            const loc = `${normalizedSiteUrl}${route.path}`;
            return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(route.lastmod)}</lastmod>\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${route.priority}</priority>\n  </url>`;
          }),
          ...(cars || [])
            .filter((car) => car?.slug)
            .map((car) => {
              const loc = `${normalizedSiteUrl}/cars/${encodeURIComponent(car.slug)}`;
              const rawDate = car.updated_at || car.published_at || nowIso;
              const parsedDate = new Date(rawDate);
              const lastmod = Number.isNaN(parsedDate.getTime()) ? nowIso : parsedDate.toISOString();
              return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>`;
            }),
        ];

        return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join('\n')}\n</urlset>\n`;
      });

      return xml;
    },

    async renderPageHtml(rawPath = '/') {
      const cleanPath = String(rawPath || '/').split('?')[0].replace(/\/+$/, '') || '/';

      if (cleanPath === '/') {
        const { value: carsResult } = await publicCarsSvc.listPublicCars({ page: 1, limit: 12, sort: 'newest' });
        const cars = carsResult?.items || [];
        const listLinks = cars
          .map(
            (car) =>
              `<li><a href="${escapeHtml(normalizedSiteUrl)}/cars/${escapeHtml(encodeURIComponent(car.slug))}">${escapeHtml(car.manufacturingYear ? `${car.manufacturingYear} ` : '')}${escapeHtml(car.name)} — ${escapeHtml(formatInrPlain(car.sellingPrice))}</a></li>`
          )
          .join('\n');

        return {
          statusCode: 200,
          html: buildHtmlDocument({
            siteUrl: normalizedSiteUrl,
            title: 'M/S Mahaveer Motors | Certified Pre-Owned Cars in Bhubaneswar',
            description:
              'Buy verified used cars in Pandara, Bhubaneswar at M/S Mahaveer Motors. 200-point mechanical check, transparent INR pricing, RC transfer, re-finance, and Car Spa.',
            canonicalUrl: `${normalizedSiteUrl}/`,
            heading: 'Drive Home Certified Pre-Owned Cars in Bhubaneswar',
            lead: 'M/S MAHAVEER MOTORS — Old Car Sale & Purchase at New Cuttack Puri Bypass, Pandara, Bhubaneswar.',
            bodyHtml: cars.length > 0 ? `<section><h2>Latest Available Vehicles</h2><ul>${listLinks}</ul></section>` : '',
            jsonLd: {
              '@context': 'https://schema.org',
              '@graph': [
                buildLocalBusinessSchema(normalizedSiteUrl),
                {
                  '@type': 'WebSite',
                  name: SHOWROOM_META.brandName,
                  url: normalizedSiteUrl,
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: `${normalizedSiteUrl}/cars?q={search_term_string}`,
                    'query-input': 'required name=search_term_string',
                  },
                },
              ],
            },
          }),
        };
      }

      if (cleanPath === '/cars') {
        const { value: carsResult } = await publicCarsSvc.listPublicCars({ page: 1, limit: 24, sort: 'newest' });
        const cars = carsResult?.items || [];
        const listLinks = cars
          .map(
            (car) =>
              `<li><a href="${escapeHtml(normalizedSiteUrl)}/cars/${escapeHtml(encodeURIComponent(car.slug))}">${escapeHtml(car.manufacturingYear ? `${car.manufacturingYear} ` : '')}${escapeHtml(car.name)} (${escapeHtml(car.fuelType?.name || '')}, ${escapeHtml(formatKmPlain(car.kilometersDriven))}) — ${escapeHtml(formatInrPlain(car.sellingPrice))}</a></li>`
          )
          .join('\n');

        return {
          statusCode: 200,
          html: buildHtmlDocument({
            siteUrl: normalizedSiteUrl,
            title: 'Buy Certified Used Cars in Bhubaneswar | M/S Mahaveer Motors',
            description:
              'Browse live verified pre-owned cars at M/S Mahaveer Motors, Pandara, Bhubaneswar. Filter by budget, brand, fuel type, transmission, and year.',
            canonicalUrl: `${normalizedSiteUrl}/cars`,
            heading: 'Available Used Car Inventory in Bhubaneswar',
            lead: 'Explore 200-point inspected used SUVs, sedans, and hatchbacks with transparent pricing and direct WhatsApp enquiry.',
            bodyHtml: cars.length > 0 ? `<section><h2>Live Inventory (${cars.length})</h2><ul>${listLinks}</ul></section>` : '',
            jsonLd: {
              '@context': 'https://schema.org',
              '@graph': [
                buildBreadcrumbSchema([
                  { name: 'Home', url: `${normalizedSiteUrl}/` },
                  { name: 'Buy Cars', url: `${normalizedSiteUrl}/cars` },
                ]),
                {
                  '@type': 'CollectionPage',
                  name: 'Available Used Car Inventory in Bhubaneswar',
                  url: `${normalizedSiteUrl}/cars`,
                },
              ],
            },
          }),
        };
      }

      const carMatch = cleanPath.match(/^\/cars\/([a-zA-Z0-9-]+)$/);
      if (carMatch) {
        const carIdOrSlug = carMatch[1];
        try {
          const { value: car } = await publicCarsSvc.getCarDetail(carIdOrSlug);
          const canonicalUrl = `${normalizedSiteUrl}/cars/${encodeURIComponent(car.slug)}`;
          const yearPrefix = car.manufacturingYear && !String(car.name).startsWith(String(car.manufacturingYear))
            ? `${car.manufacturingYear} `
            : '';
          const fullTitle = `${yearPrefix}${car.name}${car.variant ? ` ${car.variant}` : ''}`;
          const priceLabel = formatInrPlain(car.sellingPrice);
          const kmLabel = formatKmPlain(car.kilometersDriven);
          const descriptionParts = [
            `${fullTitle} (${kmLabel}`,
            car.fuelType?.name,
            car.transmission?.name,
          ].filter(Boolean);
          const description = `${descriptionParts.join(', ')}) priced at ${priceLabel} at M/S Mahaveer Motors, Pandara, Bhubaneswar.${car.description ? ` ${String(car.description).slice(0, 140)}` : ''}`;
          const ogImage = car.primaryImage?.url || car.images?.[0]?.url || `${normalizedSiteUrl}/images/brand/mahaveer-card.jpg`;
          const isSold = car.availabilityStatus === 'SOLD';
          const galleryUrls = (car.images || []).map((img) => img.url).filter(Boolean);

          return {
            statusCode: 200,
            html: buildHtmlDocument({
              siteUrl: normalizedSiteUrl,
              title: `${fullTitle} for Sale in Bhubaneswar | M/S Mahaveer Motors`,
              description,
              canonicalUrl,
              ogType: 'product',
              ogImage,
              heading: `${fullTitle} — ${priceLabel}`,
              lead: `${kmLabel} • ${car.fuelType?.name || ''} • ${car.transmission?.name || ''} • ${isSold ? 'SOLD' : 'Available in Bhubaneswar'}`,
              bodyHtml: `
                <article>
                  ${ogImage ? `<img src="${escapeHtml(ogImage)}" alt="${escapeHtml(fullTitle)}" />` : ''}
                  <ul>
                    <li>Brand: ${escapeHtml(car.brand?.name || '—')}</li>
                    <li>Model: ${escapeHtml(car.model || '—')}</li>
                    <li>Fuel Type: ${escapeHtml(car.fuelType?.name || '—')}</li>
                    <li>Transmission: ${escapeHtml(car.transmission?.name || '—')}</li>
                    <li>Kilometers Driven: ${escapeHtml(kmLabel)}</li>
                    <li>Asking Price: ${escapeHtml(priceLabel)}</li>
                  </ul>
                  ${car.description ? `<p>${escapeHtml(car.description)}</p>` : ''}
                </article>
              `,
              jsonLd: {
                '@context': 'https://schema.org',
                '@graph': [
                  buildBreadcrumbSchema([
                    { name: 'Home', url: `${normalizedSiteUrl}/` },
                    { name: 'Buy Cars', url: `${normalizedSiteUrl}/cars` },
                    { name: fullTitle, url: canonicalUrl },
                  ]),
                  {
                    '@type': ['Vehicle', 'Product'],
                    name: fullTitle,
                    description,
                    url: canonicalUrl,
                    image: galleryUrls.length > 0 ? galleryUrls : [ogImage],
                    brand: car.brand?.name ? { '@type': 'Brand', name: car.brand.name } : undefined,
                    model: car.model || undefined,
                    vehicleModelDate: car.manufacturingYear ? String(car.manufacturingYear) : undefined,
                    fuelType: car.fuelType?.name || undefined,
                    vehicleTransmission: car.transmission?.name || undefined,
                    color: car.color || undefined,
                    numberOfPreviousOwners: car.ownershipCount ?? undefined,
                    mileageFromOdometer: {
                      '@type': 'QuantitativeValue',
                      value: Number(car.kilometersDriven),
                      unitCode: 'KMT',
                    },
                    offers: {
                      '@type': 'Offer',
                      url: canonicalUrl,
                      priceCurrency: 'INR',
                      price: Number(car.sellingPrice),
                      itemCondition: 'https://schema.org/UsedCondition',
                      availability: isSold ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
                      seller: {
                        '@type': 'AutoDealer',
                        name: SHOWROOM_META.brandName,
                      },
                    },
                  },
                ],
              },
            }),
          };
        } catch {
          return {
            statusCode: 404,
            html: buildHtmlDocument({
              siteUrl: normalizedSiteUrl,
              title: 'Vehicle Not Found | M/S Mahaveer Motors',
              description: 'The requested pre-owned vehicle is unavailable or has been removed from M/S Mahaveer Motors.',
              canonicalUrl: null,
              robots: 'noindex, nofollow',
              heading: 'Vehicle Not Found (404)',
              lead: 'This vehicle listing does not exist or is no longer active in our Pandara, Bhubaneswar inventory.',
              bodyHtml: `<p><a href="${escapeHtml(normalizedSiteUrl)}/cars">Browse Available Used Cars</a></p>`,
            }),
          };
        }
      }

      if (cleanPath === '/about') {
        return {
          statusCode: 200,
          html: buildHtmlDocument({
            siteUrl: normalizedSiteUrl,
            title: 'About M/S Mahaveer Motors | Used Car Showroom in Pandara, Bhubaneswar',
            description:
              'Visit M/S Mahaveer Motors led by Proprietor Jilu Prusty at New Cuttack Puri Bypass, Pandara, Bhubaneswar for certified used cars, re-finance, and Car Spa.',
            canonicalUrl: `${normalizedSiteUrl}/about`,
            heading: 'About M/S Mahaveer Motors — Pandara, Bhubaneswar',
            lead: 'Proprietor Jilu Prusty’s complete unit for old car sale & purchase, re-finance facility, and Car Spa detailing in Bhubaneswar, Odisha.',
            jsonLd: {
              '@context': 'https://schema.org',
              '@graph': [
                buildBreadcrumbSchema([
                  { name: 'Home', url: `${normalizedSiteUrl}/` },
                  { name: 'About Us', url: `${normalizedSiteUrl}/about` },
                ]),
                buildLocalBusinessSchema(normalizedSiteUrl),
              ],
            },
          }),
        };
      }

      if (cleanPath === '/faq') {
        const faqHtml = `<dl>${FAQ_ENTRIES.map(
          (f) => `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`
        ).join('')}</dl>`;

        return {
          statusCode: 200,
          html: buildHtmlDocument({
            siteUrl: normalizedSiteUrl,
            title: 'FAQ — Buying, Re-Finance & Car Spa | M/S Mahaveer Motors',
            description:
              'Common questions on 200-point vehicle inspection, car re-finance loans, sell/exchange, RTO RC transfer, and Car Spa at M/S Mahaveer Motors Bhubaneswar.',
            canonicalUrl: `${normalizedSiteUrl}/faq`,
            heading: 'Frequently Asked Questions — M/S Mahaveer Motors',
            lead: 'Everything buyers and sellers ask about certified pre-owned cars at Pandara, Bhubaneswar.',
            bodyHtml: faqHtml,
            jsonLd: {
              '@context': 'https://schema.org',
              '@graph': [
                buildBreadcrumbSchema([
                  { name: 'Home', url: `${normalizedSiteUrl}/` },
                  { name: 'FAQ', url: `${normalizedSiteUrl}/faq` },
                ]),
                {
                  '@type': 'FAQPage',
                  mainEntity: FAQ_ENTRIES.map((item) => ({
                    '@type': 'Question',
                    name: item.q,
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: item.a,
                    },
                  })),
                },
              ],
            },
          }),
        };
      }

      if (cleanPath === '/privacy') {
        return {
          statusCode: 200,
          html: buildHtmlDocument({
            siteUrl: normalizedSiteUrl,
            title: 'Privacy & Storefront Security | M/S Mahaveer Motors',
            description:
              'How M/S Mahaveer Motors protects customer inquiry data with phone number masking, zero tracking cookies, and no forced buyer logins.',
            canonicalUrl: `${normalizedSiteUrl}/privacy`,
            heading: 'Privacy & Data Protection — M/S Mahaveer Motors',
            lead: 'Zero customer registration, masked contact numbers, and local browser wishlist storage.',
            jsonLd: {
              '@context': 'https://schema.org',
              '@graph': [
                buildBreadcrumbSchema([
                  { name: 'Home', url: `${normalizedSiteUrl}/` },
                  { name: 'Trust & Privacy', url: `${normalizedSiteUrl}/privacy` },
                ]),
              ],
            },
          }),
        };
      }

      return {
        statusCode: 404,
        html: buildHtmlDocument({
          siteUrl: normalizedSiteUrl,
          title: '404 Page Not Found | M/S Mahaveer Motors',
          description: 'The requested page could not be found on M/S Mahaveer Motors.',
          canonicalUrl: null,
          robots: 'noindex, nofollow',
          heading: '404 — Page Not Found',
          lead: 'The page you requested does not exist or may have moved.',
          bodyHtml: `<p><a href="${escapeHtml(normalizedSiteUrl)}/">Go to Home</a> | <a href="${escapeHtml(normalizedSiteUrl)}/cars">Browse Cars</a></p>`,
        }),
      };
    },
  };
}

export const seoService = createSeoService();
