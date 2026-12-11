import { ValidationError } from '../errors/AppError.js';

/**
 * Validates req.body, req.query, and req.params against Zod schemas.
 * Stores sanitized output on req.validated without mutating read-only Express 5 req.query getters.
 */
export function validateRequest({ body, query, params } = {}) {
  return function zodValidationMiddleware(req, _res, next) {
    const validated = {};
    const collectedIssues = [];

    const targets = [
      ['params', params, req.params],
      ['query', query, req.query],
      ['body', body, req.body],
    ];

    for (const [key, schema, value] of targets) {
      if (!schema) continue;
      const result = schema.safeParse(value);
      if (!result.success) {
        for (const issue of result.error.issues) {
          collectedIssues.push({
            location: key,
            field: issue.path.join('.') || key,
            issue: issue.message,
          });
        }
      } else {
        validated[key] = result.data;
      }
    }

    if (collectedIssues.length > 0) {
      return next(new ValidationError('Request validation failed', collectedIssues));
    }

    req.validated = { ...(req.validated || {}), ...validated };
    return next();
  };
}
