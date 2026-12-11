import { fileTypeFromBuffer } from 'file-type';
import { PayloadTooLargeError, UnsupportedMediaError, ValidationError } from '../../errors/AppError.js';

export const ALLOWED_IMAGE_MIME_TYPES = Object.freeze(new Set(['image/jpeg', 'image/png', 'image/webp']));
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMAGES_PER_REQUEST = 10;
export const MAX_IMAGES_PER_CAR = 15;

/**
 * Validates raw image buffer size and binary magic bytes (rejects spoofed extensions/SVG/HTML).
 * Returns the true detected MIME type and file extension.
 */
export async function validateImageBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ValidationError('Empty image buffer provided');
  }

  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw new PayloadTooLargeError(`Image exceeds maximum allowed size of ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)} MB`);
  }

  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_IMAGE_MIME_TYPES.has(detected.mime)) {
    throw new UnsupportedMediaError('Unsupported image format. Only JPEG, PNG, and WebP images are allowed.');
  }

  return {
    mimeType: detected.mime,
    ext: detected.ext,
    sizeBytes: buffer.length,
  };
}

/**
 * Converts a validated image buffer into a Base64 Data URI for Cloudinary upload.
 * Note: Never persist Data URIs or Base64 strings inside TiDB; store only the returned CDN URL and public_id.
 */
export function bufferToBase64DataUri(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ValidationError('Cannot encode empty buffer to Base64 Data URI');
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    throw new UnsupportedMediaError(`Unsupported MIME type for Base64 Data URI: ${mimeType}`);
  }
  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}
