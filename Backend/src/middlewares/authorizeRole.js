import { AuthenticationError, AuthorizationError } from '../errors/AppError.js';

export function authorizeRole(...allowedRoles) {
  return function rbacGuard(req, _res, next) {
    if (!req.admin) {
      return next(new AuthenticationError('Authentication required'));
    }

    if (!allowedRoles.includes(req.admin.role)) {
      return next(new AuthorizationError('You do not have permission to perform this action'));
    }

    return next();
  };
}
