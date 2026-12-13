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

async function publicRequest(path, { method = 'GET', body = undefined } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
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
  listCars: (params = {}) => publicRequest(`/cars${buildQuery(params)}`),
  getFeaturedCars: (limit = 8) => publicRequest(`/cars/featured?limit=${limit}`),
  searchCars: (params = {}) => publicRequest(`/cars/search${buildQuery(params)}`),
  getCarDetail: (idOrSlug) => publicRequest(`/cars/${encodeURIComponent(idOrSlug)}`),
  getSimilarCars: (carId, limit = 4) => publicRequest(`/cars/${carId}/similar?limit=${limit}`),
  getCategories: () => publicRequest('/categories'),
  getBrands: (withCounts = false) => publicRequest(`/brands?with_counts=${withCounts}`),
  getFiltersMetadata: () => publicRequest('/filters/metadata'),
  getRecommendations: (params = {}) => publicRequest(`/recommendations${buildQuery(params)}`),
  createWhatsappInquiry: (payload) => publicRequest('/inquiries/whatsapp', { method: 'POST', body: payload }),
};
