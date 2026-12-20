import { NotFoundError } from '../errors/AppError.js';
import { mapErrorToAppError } from '../errors/errorMapper.js';
import { recordRuntimeLog } from '../modules/audit/runtimeLogBuffer.js';
import { sendError } from '../utils/response.js';

export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const mapped = mapErrorToAppError(err);
  const safePath = String(req.originalUrl || req.url || '').split('?')[0];

  if (mapped.statusCode >= 500) {
    recordRuntimeLog({
      level: 'ERROR',
      action: mapped.code || 'INTERNAL_ERROR',
      entityType: 'http',
      message: `${req.method} ${safePath} -> ${mapped.statusCode} ${mapped.message}`,
      metadata: {
        statusCode: mapped.statusCode,
        code: mapped.code,
        method: req.method,
        path: safePath,
        reason: err?.message || undefined,
      },
      requestId: req.requestId ?? null,
      ipAddress: req.ip ?? null,
    });
    req.log?.error({ err, requestId: req.requestId, _capturedRuntime: true }, 'Unhandled server error');
  } else {
    recordRuntimeLog({
      level: 'WARN',
      action: mapped.code || 'REQUEST_WARNING',
      entityType: 'http',
      message: `${req.method} ${safePath} -> ${mapped.statusCode} ${mapped.message}`,
      metadata: {
        statusCode: mapped.statusCode,
        code: mapped.code,
        method: req.method,
        path: safePath,
      },
      requestId: req.requestId ?? null,
      ipAddress: req.ip ?? null,
    });
    req.log?.warn(
      { code: mapped.code, statusCode: mapped.statusCode, requestId: req.requestId, _capturedRuntime: true },
      mapped.message
    );
  }

  return sendError(res, {
    statusCode: mapped.statusCode,
    code: mapped.code,
    message: mapped.message,
    details: mapped.details,
  });
}
