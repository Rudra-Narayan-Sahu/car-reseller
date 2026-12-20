import { ZodError } from 'zod';
import {
  AppError,
  AuthenticationError,
  ConflictError,
  PayloadTooLargeError,
  ValidationError,
} from './AppError.js';

export function mapErrorToAppError(err) {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'root',
      issue: issue.message,
    }));
    return new ValidationError('Request validation failed', details);
  }

  // Malformed or oversized request body from express.json() / express.urlencoded()
  if (err?.type === 'entity.too.large' || err?.statusCode === 413 || err?.status === 413) {
    return new PayloadTooLargeError('Request payload exceeds maximum allowed size');
  }
  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return new ValidationError('Malformed JSON request body');
  }

  // Multer upload limit errors
  if (err?.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE' || err.code === 'LIMIT_FILE_COUNT') {
      return new PayloadTooLargeError(err.message);
    }
    return new ValidationError(err.message);
  }

  // jose JWT / JWS / algorithm policy errors
  if (
    typeof err?.code === 'string' &&
    (err.code.startsWith('ERR_JWT_') || err.code.startsWith('ERR_JWS_') || err.code.startsWith('ERR_JOSE_'))
  ) {
    return new AuthenticationError('Invalid or expired access token');
  }

  // TiDB / mysql2 SQL errors
  if (err?.code === 'ER_DUP_ENTRY') {
    return new ConflictError('A record with the same unique identifier already exists');
  }
  if (err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.code === 'ER_NO_REFERENCED_ROW') {
    return new ValidationError('Referenced category, brand, fuel type, or transmission does not exist');
  }
  if (err?.code === 'ER_ROW_IS_REFERENCED_2' || err?.code === 'ER_ROW_IS_REFERENCED') {
    return new ConflictError('Cannot delete record while dependent records exist');
  }

  return new AppError('Internal server error', {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    isOperational: false,
  });
}
