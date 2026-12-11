export function attachDebugCacheHeader(res, cacheStatus, isProduction = process.env.NODE_ENV === 'production') {
  if (!isProduction && cacheStatus) {
    res.setHeader('X-Cache', cacheStatus);
  }
}

export function sendSuccess(res, { statusCode = 200, data = null, meta = undefined } = {}) {
  const payload = {
    success: true,
    data,
    ...(meta !== undefined ? { meta } : {}),
    requestId: res.req?.requestId ?? null,
  };
  return res.status(statusCode).json(payload);
}

export function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Internal server error', details = undefined } = {}) {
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
