function normalizeApiBase(raw) {
  const trimmed = (raw || '/api/v1').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (!parsed.pathname || parsed.pathname === '/') {
        return `${trimmed}/api/v1`;
      }
    } catch {
      // fall back to trimmed string
    }
  }
  return trimmed || '/api/v1';
}

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_BASE_URL);

async function publicRequest(path, { method = 'GET', body = undefined, signal = undefined } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    // Public customer storefront is stateless: never transmit cookies or admin credentials
    credentials: 'omit',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(payload?.error?.message || `Request failed (${res.status})`);
  }
  return payload;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const userApi = {
  getHomeData: (options = {}) => publicRequest('/home', options),
  listCars: (params = {}, options = {}) => publicRequest(`/cars${buildQuery(params)}`, options),
  getFeaturedCars: (limit = 8, options = {}) => publicRequest(`/cars/featured?limit=${limit}`, options),
  searchCars: (params = {}, options = {}) => publicRequest(`/cars/search${buildQuery(params)}`, options),
  getCarDetail: (idOrSlug, options = {}) =>
    publicRequest(`/cars/${encodeURIComponent(String(idOrSlug))}`, options),
  getSimilarCars: (carId, limit = 4, options = {}) =>
    publicRequest(`/cars/${encodeURIComponent(String(carId))}/similar?limit=${limit}`, options),
  getCategories: (options = {}) => publicRequest('/categories', options),
  getBrands: (withCounts = false, options = {}) => publicRequest(`/brands?with_counts=${withCounts}`, options),
  getFiltersMetadata: (options = {}) => publicRequest('/filters/metadata', options),
  getRecommendations: (params = {}, options = {}) =>
    publicRequest(`/recommendations${buildQuery(params)}`, options),
  createWhatsappInquiry: (payload) => publicRequest('/inquiries/whatsapp', { method: 'POST', body: payload }),
  createShowroomQuery: (payload) => publicRequest('/showroom-queries', { method: 'POST', body: payload }),
  trackWhatsappClick: (carId) => {
    const id = Number(carId);
    if (!Number.isInteger(id) || id <= 0) return;
    fetch(`${API_BASE}/inquiries/whatsapp`, {
      method: 'POST',
      credentials: 'omit',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ car_id: id }),
    }).catch(() => {});
  },
};
