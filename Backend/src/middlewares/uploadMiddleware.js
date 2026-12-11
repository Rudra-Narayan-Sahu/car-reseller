import multer from 'multer';
import { ValidationError } from '../errors/AppError.js';
import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_REQUEST,
  validateImageBuffer,
} from '../integrations/storage/storageAdapter.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_IMAGES_PER_REQUEST,
  },
});

export const parseCarImageMultipart = upload.array('images', MAX_IMAGES_PER_REQUEST);

/**
 * Verifies every uploaded buffer's binary magic bytes before passing control to controller/service.
 * Note: Buffers remain in memory and are converted one-by-one to Base64 Data URIs inside CloudinaryStorageAdapter.
 */
export const validateUploadedImages = asyncHandler(async (req, _res, next) => {
  const files = req.files;
  if (!Array.isArray(files) || files.length === 0) {
    throw new ValidationError('At least one image file is required in the "images" field');
  }

  for (const file of files) {
    const meta = await validateImageBuffer(file.buffer);
    file.detectedMime = meta.mimeType;
    file.detectedExt = meta.ext;
  }

  next();
});
