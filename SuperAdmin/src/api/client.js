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

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'UNKNOWN_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let inMemoryAccessToken = null;
let refreshPromise = null;
let onSessionExpiredCallback = null;

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function setOnSessionExpired(cb) {
  onSessionExpiredCallback = cb;
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-Requested-With': 'AutozaAdmin',
        },
      });
      const payload = await parseJsonSafe(res);
      if (!res.ok || !payload?.data?.accessToken) {
        setAccessToken(null);
        return null;
      }
      setAccessToken(payload.data.accessToken);
      return payload.data;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest(
  path,
  { method = 'GET', body = undefined, headers = {}, auth = false, retryOn401 = true, csrf = false } = {}
) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const finalHeaders = {
    ...(isFormData || body === undefined ? {} : { 'Content-Type': 'application/json' }),
    ...(csrf ? { 'X-Requested-With': 'AutozaAdmin' } : {}),
    ...(auth && inMemoryAccessToken ? { Authorization: `Bearer ${inMemoryAccessToken}` } : {}),
    ...headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: finalHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (res.status === 401 && auth && retryOn401) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      return apiRequest(path, { method, body, headers, auth, retryOn401: false, csrf });
    }
    if (onSessionExpiredCallback) {
      onSessionExpiredCallback();
    }
  }

  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new ApiError(payload?.error?.message || `Request failed (${res.status})`, {
      status: res.status,
      code: payload?.error?.code || 'REQUEST_FAILED',
      details: payload?.error?.details || null,
    });
  }

  return payload;
}
