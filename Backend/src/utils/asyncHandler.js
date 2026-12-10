/**
 * Wraps async route handlers/controllers so rejected promises always forward to Express error middleware.
 */
export function asyncHandler(fn) {
  return function wrappedAsyncHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
