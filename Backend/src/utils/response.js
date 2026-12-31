import crypto from 'node:crypto';

export function attachDebugCacheHeader(res, cacheStatus, isProduction = process.env.NODE_ENV === 'production') {
  if (!isProduction && cacheStatus) {
    res.setHeader('X-Cache', cacheStatus);
  }
}

function normalizeEtagValue(tag) {
  const trimmed = String(tag || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('W/') ? trimmed.slice(2).trim() : trimmed;
}

export function computeContentETag(entity) {
  const serialized = JSON.stringify(entity);
  const digest = crypto.createHash('sha256').update(serialized).digest('base64url').slice(0, 22);
  const byteLen = Buffer.byteLength(serialized, 'utf8').toString(16);
  return `W/"${byteLen}-${digest}"`;
}

export function isETagMatch(ifNoneMatchHeader, currentEtag) {
  if (!ifNoneMatchHeader || !currentEtag) return false;
  const headerVal = String(ifNoneMatchHeader).trim();
  if (headerVal === '*') return true;

  const target = normalizeEtagValue(currentEtag);
  const candidates = headerVal.split(',');
  for (const candidate of candidates) {
    if (normalizeEtagValue(candidate) === target) {
      return true;
    }
  }
  return false;
}

export function sendSuccess(
  res,
  { statusCode = 200, data = null, meta = undefined, cacheControl = undefined, etag = undefined } = {}
) {
  const method = String(res.req?.method || 'GET').toUpperCase();
  const isConditionalEligible = statusCode === 200 && (method === 'GET' || method === 'HEAD');

  const existingCc = String(res.getHeader('Cache-Control') || '');
  const effectiveCc = cacheControl || existingCc;
  const isNoStore = /\bno-store\b/i.test(effectiveCc);

  if (isConditionalEligible && !isNoStore && etag !== false) {
    if (cacheControl && !existingCc) {
      res.setHeader('Cache-Control', cacheControl);
    }

    const entityTag = typeof etag === 'string' ? etag : computeContentETag({ data, meta });
    res.setHeader('ETag', entityTag);

    if (isETagMatch(res.req?.headers?.['if-none-match'], entityTag)) {
      return res.status(304).end();
    }
  }

  const payload = {
    success: true,
    data,
    ...(meta !== undefined ? { meta } : {}),
    requestId: res.req?.requestId ?? null,
  };
  return res.status(statusCode).json(payload);
}

export function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Internal server error', details = undefined } = {}) {
  if (!res.getHeader('Cache-Control')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
    requestId: res.req?.requestId ?? null,
  };
  return res.status(statusCode).json(payload);
}
