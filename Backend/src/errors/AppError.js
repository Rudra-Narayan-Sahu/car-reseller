export class AppError extends Error {
  constructor(message, { statusCode = 500, code = 'INTERNAL_ERROR', details = undefined, isOperational = true } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = undefined) {
    super(message, { statusCode: 400, code: 'VALIDATION_ERROR', details });
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, { statusCode: 401, code: 'AUTHENTICATION_ERROR' });
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, { statusCode: 403, code: 'AUTHORIZATION_ERROR' });
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, { statusCode: 404, code: 'NOT_FOUND' });
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict', details = undefined) {
    super(message, { statusCode: 409, code: 'CONFLICT', details });
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = 'Uploaded file exceeds maximum allowed size') {
    super(message, { statusCode: 413, code: 'PAYLOAD_TOO_LARGE' });
  }
}

export class UnsupportedMediaError extends AppError {
  constructor(message = 'Unsupported file format') {
    super(message, { statusCode: 415, code: 'UNSUPPORTED_MEDIA_TYPE' });
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests, please try again later') {
    super(message, { statusCode: 429, code: 'RATE_LIMIT_EXCEEDED' });
  }
}

export class ExternalServiceError extends AppError {
  constructor(message = 'Upstream service error') {
    super(message, { statusCode: 502, code: 'EXTERNAL_SERVICE_ERROR' });
  }
}
