import { NotFoundError } from '../errors/AppError.js';
import { mapErrorToAppError } from '../errors/errorMapper.js';
import { sendError } from '../utils/response.js';

export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const mapped = mapErrorToAppError(err);

  if (mapped.statusCode >= 500) {
    req.log?.error({ err, requestId: req.requestId }, 'Unhandled server error');
  } else {
    req.log?.warn(
      { code: mapped.code, statusCode: mapped.statusCode, requestId: req.requestId },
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
