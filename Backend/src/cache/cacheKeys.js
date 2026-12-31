export const CACHE_NAMESPACES = Object.freeze({
  CARS: 'autoza:v1:ns:cars',
  CATALOG: 'autoza:v1:ns:catalog',
  ADMIN_DASH: 'autoza:v1:ns:admin_dash',
});

export const CACHE_TTLS = Object.freeze({
  CAR_LIST: 300,
  CAR_FEATURED: 600,
  CAR_DETAIL: 900,
  CAR_SIMILAR: 600,
  RECOMMENDATIONS: 300,
  REC_POOL: 300,
  CATALOG_LOOKUPS: 3600,
  HOME_BUNDLE: 300,
  ADMIN_DASHBOARD: 60,
  SITEMAP: 300,
  SEO_RENDER: 300,
});

export function canonicalCarIdentifier(idOrSlug) {
  const trimmed = String(idOrSlug ?? '').trim();
  if (/^\d+$/.test(trimmed)) {
    return String(Number(trimmed));
  }
  return trimmed.toLowerCase();
}

export const cacheKeys = {
  carList(nsVersion, queryHash) {
    return `autoza:v1:cars:list:v${nsVersion}:${queryHash}`;
  },
  featuredCars(nsVersion, limit) {
    return `autoza:v1:cars:featured:v${nsVersion}:${limit}`;
  },
  carDetail(idOrSlug, nsVersion = null) {
    const normalized = canonicalCarIdentifier(idOrSlug);
    return nsVersion
      ? `autoza:v1:cars:detail:v${nsVersion}:${normalized}`
      : `autoza:v1:cars:detail:${normalized}`;
  },
  similarCars(carId, nsVersion, limit) {
    return `autoza:v1:cars:similar:${carId}:v${nsVersion}:${limit}`;
  },
  recommendations(nsVersion, prefsHash) {
    return `autoza:v1:recs:v${nsVersion}:${prefsHash}`;
  },
  recPool(nsVersion) {
    return `autoza:v1:cars:rec_pool:v${nsVersion}`;
  },
  catalogLookups(nsVersion, subKey) {
    return `autoza:v1:catalog:${subKey}:v${nsVersion}`;
  },
  adminDashboard(nsVersion) {
    return `autoza:v1:admin:dashboard:v${nsVersion}`;
  },
  sitemap(nsVersion) {
    return `autoza:v1:seo:sitemap:v${nsVersion}`;
  },
  seoRender(nsVersion, pathHash) {
    return `autoza:v1:seo:render:v${nsVersion}:${pathHash}`;
  },
  homeBundle(carsNs, catalogNs) {
    return `autoza:v1:home:v${carsNs}:cat${catalogNs}`;
  },
};
