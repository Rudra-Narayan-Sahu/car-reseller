import { useEffect } from 'react';
import { SHOWROOM_INFO } from '../config/showroom.js';

const DEFAULT_PRODUCTION_ORIGIN = 'https://www.mahaveermotorspandrabbsr.com';

export function getPublicSiteOrigin() {
  const configured = import.meta.env?.VITE_SITE_URL;
  if (configured && /^https?:\/\//i.test(String(configured).trim())) {
    return String(configured).trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin.replace(/\/+$/, '');
    if (!origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      return origin;
    }
  }
  return DEFAULT_PRODUCTION_ORIGIN;
}

export function buildAbsoluteUrl(path = '/') {
  const origin = getPublicSiteOrigin();
  const normalizedPath = String(path || '/').startsWith('/') ? String(path) : `/${path}`;
  return `${origin}${normalizedPath}`;
}

export function buildLocalBusinessSchema(siteOrigin = getPublicSiteOrigin()) {
  return {
    '@type': 'AutoDealer',
    '@id': `${siteOrigin}/#autodealer`,
    name: SHOWROOM_INFO.brandName,
    alternateName: [
      'Mahaveer Motors Pandra Bhubaneswar',
      'Mahaveer Motors Preowned Car Showroom BBSR',
    ],
    description:
      'Reliable pre-owned and 2nd hand car showroom in Pandara (Pandra), Bhubaneswar, Odisha, India to buy, sell & exchange affordable certified used cars with RC transfer, re-finance, and Car Spa.',
    url: siteOrigin,
    image: `${siteOrigin}/images/brand/mahaveer-card.jpg`,
    logo: `${siteOrigin}/images/brand/mm-logo.jpg`,
    telephone: SHOWROOM_INFO.phones[0].tel,
    email: SHOWROOM_INFO.email,
    founder: {
      '@type': 'Person',
      name: SHOWROOM_INFO.proprietor,
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'New Cuttack Puri Bypass, Pandara',
      addressLocality: 'Bhubaneswar',
      addressRegion: 'Odisha',
      postalCode: '751010',
      addressCountry: 'IN',
    },
    areaServed: ['Bhubaneswar', 'Pandara', 'Pandra', 'BBSR', 'Cuttack', 'Odisha'],
    hasMap: SHOWROOM_INFO.mapUrl,
    sameAs: [SHOWROOM_INFO.socialLinks.instagram, SHOWROOM_INFO.socialLinks.facebook],
  };
}

export function buildBreadcrumbSchema(items = []) {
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

function upsertMetaTag(selector, attrName, attrValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(selector);
  if (content === null || content === undefined || content === '') {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
}

function upsertCanonicalLink(href) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(schemaObject) {
  if (typeof document === 'undefined') return;
  let script = document.head.querySelector('script#seo-jsonld[type="application/ld+json"]');
  if (!schemaObject) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = 'seo-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schemaObject).replace(/</g, '\\u003c');
}

/**
 * Updates document <title>, meta description, robots, canonical URL, Open Graph,
 * Twitter Card metadata, and structured JSON-LD cleanly with zero dependencies.
 */
export function useSeo({
  title,
  description,
  canonicalPath,
  robots = 'index, follow',
  ogType = 'website',
  ogImage = null,
  ogImageAlt = `${SHOWROOM_INFO.brandName} — Pandara, Bhubaneswar`,
  jsonLd = null,
}) {
  const canonicalUrl = canonicalPath ? buildAbsoluteUrl(canonicalPath) : null;
  const resolvedOgImage = ogImage || buildAbsoluteUrl('/images/brand/mahaveer-card.jpg');
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (title) {
      document.title = title;
    }

    upsertMetaTag('meta[name="description"]', 'name', 'description', description);
    upsertMetaTag('meta[name="robots"]', 'name', 'robots', robots);
    upsertCanonicalLink(canonicalUrl);

    upsertMetaTag('meta[property="og:type"]', 'property', 'og:type', ogType);
    upsertMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', SHOWROOM_INFO.brandName);
    upsertMetaTag('meta[property="og:locale"]', 'property', 'og:locale', 'en_IN');
    upsertMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
    upsertMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    upsertMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMetaTag('meta[property="og:image"]', 'property', 'og:image', resolvedOgImage);
    upsertMetaTag('meta[property="og:image:alt"]', 'property', 'og:image:alt', ogImageAlt);

    upsertMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    upsertMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    upsertMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', resolvedOgImage);

    upsertJsonLd(serializedJsonLd ? JSON.parse(serializedJsonLd) : null);
  }, [title, description, canonicalUrl, robots, ogType, resolvedOgImage, ogImageAlt, serializedJsonLd]);
}
