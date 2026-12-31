import zlib from 'node:zlib';
import compression from 'compression';

const PRECOMPRESSED_PREFIXES = ['image/', 'video/', 'audio/', 'font/'];
const PRECOMPRESSED_TYPES = new Set([
  'application/zip',
  'application/gzip',
  'application/x-gzip',
  'application/x-brotli',
  'application/pdf',
]);

export function shouldCompressResponse(req, res) {
  if (req.headers['x-no-compression']) {
    return false;
  }

  const contentType = String(res.getHeader('Content-Type') || '').toLowerCase();
  const mime = contentType.split(';')[0].trim();

  if (mime) {
    if (PRECOMPRESSED_PREFIXES.some((prefix) => mime.startsWith(prefix))) {
      return false;
    }
    if (PRECOMPRESSED_TYPES.has(mime)) {
      return false;
    }
  }

  return compression.filter(req, res);
}

/**
 * HTTP compression middleware preferring Brotli (quality 4 for low-latency dynamic JSON/HTML)
 * with automatic gzip fallback, 1 KB minimum threshold, and skip rules for binary media.
 */
export function createHttpCompressionMiddleware() {
  return compression({
    threshold: 1024,
    level: zlib.constants.Z_DEFAULT_COMPRESSION,
    brotli: {
      params: {
        [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
        [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
      },
    },
    filter: shouldCompressResponse,
  });
}
