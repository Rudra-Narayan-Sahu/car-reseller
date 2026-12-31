export const config = {
  api: {
    bodyParser: false,
  },
};

const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'POST']);
const ALLOWED_PUBLIC_PREFIXES = [
  '/api/v1/home',
  '/api/v1/cars',
  '/api/v1/categories',
  '/api/v1/brands',
  '/api/v1/filters',
  '/api/v1/recommendations',
  '/api/v1/inquiries',
  '/api/v1/showroom-queries',
];

function resolveUpstreamBase(rawValue) {
  const trimmed = String(rawValue || '').trim().replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isAllowedPublicPath(proxyPath) {
  if (!proxyPath || typeof proxyPath !== 'string' || !proxyPath.startsWith('/')) return false;
  if (/(?:\.\.|\/\/|\\|@|:\/\/|%2e|%5c)/i.test(proxyPath)) return false;

  if (proxyPath === '/sitemap.xml' || proxyPath === '/seo/render' || proxyPath === '/api/v1') {
    return true;
  }

  return ALLOWED_PUBLIC_PREFIXES.some(
    (prefix) => proxyPath === prefix || proxyPath.startsWith(`${prefix}/`)
  );
}

async function readRequestBody(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined;
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body);
  if (req.body && typeof req.body === 'object' && req.readableEnded) {
    return Buffer.from(JSON.stringify(req.body));
  }

  const chunks = [];
  let totalBytes = 0;
  const MAX_BYTES = 1024 * 1024; // 1 MB public JSON safeguard

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_BYTES) {
      const err = new Error('Payload too large');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(buf);
  }

  return chunks.length > 0 ? Buffer.concat(chunks) : undefined;
}

function copySafeRequestHeaders(req) {
  const headers = new Headers();
  const forwardNames = [
    'accept',
    'accept-language',
    'content-type',
    'if-none-match',
    'user-agent',
    'x-request-id',
  ];

  for (const name of forwardNames) {
    const value = req.headers?.[name];
    if (value) headers.set(name, Array.isArray(value) ? value.join(', ') : String(value));
  }

  const forwardedFor = req.headers?.['x-vercel-forwarded-for'] || req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress;
  if (forwardedFor) {
    headers.set('x-forwarded-for', Array.isArray(forwardedFor) ? forwardedFor[0] : String(forwardedFor));
  }

  return headers;
}

export default async function handler(req, res) {
  const method = String(req.method || 'GET').toUpperCase();
  if (!ALLOWED_METHODS.has(method)) {
    res.setHeader('Allow', 'GET, HEAD, POST');
    return res.status(405).json({
      success: false,
      error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' },
    });
  }

  const upstreamBase = resolveUpstreamBase(process.env.API);
  if (!upstreamBase) {
    return res.status(503).json({
      success: false,
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Backend API is not configured' },
    });
  }

  const incomingUrl = new URL(req.url || '/', 'http://localhost');
  const rawProxyPath = incomingUrl.searchParams.get('__proxyPath') || incomingUrl.pathname;
  incomingUrl.searchParams.delete('__proxyPath');

  const rawPathStr = String(rawProxyPath || '').trim();
  const proxyPath = rawPathStr.length > 1 ? rawPathStr.replace(/\/+$/, '') : rawPathStr;
  if (!isAllowedPublicPath(proxyPath)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Requested endpoint was not found' },
    });
  }

  const upstreamUrl = new URL(`${upstreamBase.origin}${upstreamBase.pathname.replace(/\/+$/, '')}${proxyPath}`);
  if (upstreamUrl.origin !== upstreamBase.origin) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_REQUEST', message: 'Invalid request path' },
    });
  }

  incomingUrl.searchParams.forEach((value, key) => {
    upstreamUrl.searchParams.append(key, value);
  });

  let bodyBuffer;
  try {
    bodyBuffer = await readRequestBody(req);
  } catch (err) {
    return res.status(err.statusCode || 400).json({
      success: false,
      error: { code: 'INVALID_BODY', message: 'Request payload is invalid or too large' },
    });
  }

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method,
      headers: copySafeRequestHeaders(req),
      body: bodyBuffer,
      redirect: 'manual',
      signal: AbortSignal.timeout(50000),
    });

    const passthroughHeaders = [
      'content-type',
      'cache-control',
      'etag',
      'x-request-id',
      'ratelimit-limit',
      'ratelimit-remaining',
      'ratelimit-reset',
      'retry-after',
    ];
    for (const name of passthroughHeaders) {
      const value = upstreamRes.headers.get(name);
      if (value) res.setHeader(name, value);
    }

    if (upstreamRes.status === 304) {
      return res.status(304).end();
    }

    const payload = Buffer.from(await upstreamRes.arrayBuffer());
    return res.status(upstreamRes.status).send(payload);
  } catch {
    return res.status(502).json({
      success: false,
      error: { code: 'BAD_GATEWAY', message: 'Unable to reach showroom service right now' },
    });
  }
}
