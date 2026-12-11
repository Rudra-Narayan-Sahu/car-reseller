import { env } from '../config/env.js';
import { AuthorizationError } from '../errors/AppError.js';

/**
 * Protects cookie-based auth endpoints (/refresh, /logout) from Cross-Site Request Forgery:
 * 1. Validates Origin (or Referer origin) against CORS_ALLOWED_ORIGINS when present.
 * 2. Requires a custom non-simple header (X-Requested-With) so plain HTML forms cannot trigger state changes.
 */
export function csrfOriginGuard(req, _res, next) {
  const origin = req.get('origin');
  const referer = req.get('referer');

  let requestOrigin = origin;
  if (!requestOrigin && referer) {
    try {
      requestOrigin = new URL(referer).origin;
    } catch {
      return next(new AuthorizationError('Invalid request Referer header'));
    }
  }

  if (requestOrigin && !env.CORS_ALLOWED_ORIGINS.includes(requestOrigin)) {
    return next(new AuthorizationError(`Cross-origin request from ${requestOrigin} rejected`));
  }

  const requestedWith = req.get('x-requested-with');
  if (!requestedWith) {
    return next(new AuthorizationError('Missing X-Requested-With security header'));
  }

  return next();
}
