export const PUBLIC_CACHE_POLICIES = Object.freeze({
  CAR_LIST: 'public, max-age=15, s-maxage=60, stale-while-revalidate=300',
  CAR_FEATURED: 'public, max-age=30, s-maxage=120, stale-while-revalidate=600',
  CAR_DETAIL: 'public, max-age=30, s-maxage=120, stale-while-revalidate=600',
  CAR_SIMILAR: 'public, max-age=30, s-maxage=120, stale-while-revalidate=600',
  CATALOG_LOOKUPS: 'public, max-age=60, s-maxage=300, stale-while-revalidate=1800',
  RECOMMENDATIONS: 'public, max-age=15, s-maxage=60, stale-while-revalidate=300',
  HOME_BUNDLE: 'public, max-age=20, s-maxage=60, stale-while-revalidate=300',
});

export function noStoreAdminCache(_req, res, next) {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.vary('Origin');
  res.vary('Authorization');
  next();
}
