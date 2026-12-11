import { cloudinary, configureCloudinary } from '../../config/cloudinary.js';
import { ExternalServiceError } from '../../errors/AppError.js';
import { bufferToBase64DataUri, validateImageBuffer } from './storageAdapter.js';

export class CloudinaryStorageAdapter {
  constructor({ client = null } = {}) {
    this.client = client;
  }

  #getClient() {
    if (this.client) return this.client;
    const configured = configureCloudinary();
    if (!configured) {
      throw new ExternalServiceError('Cloudinary storage is not configured');
    }
    this.client = configured;
    return this.client;
  }

  /**
   * Validates magic bytes, converts the in-memory Buffer to a Base64 Data URI,
   * and uploads it to Cloudinary without writing temporary files to disk.
   */
  async uploadImage({ buffer, folder = 'autoza/cars', publicId = undefined }) {
    const client = this.#getClient();
    const { mimeType, sizeBytes } = await validateImageBuffer(buffer);
    const base64DataUri = bufferToBase64DataUri(buffer, mimeType);

    try {
      const result = await client.uploader.upload(base64DataUri, {
        folder,
        ...(publicId ? { public_id: publicId } : {}),
        resource_type: 'image',
        overwrite: false,
        unique_filename: true,
      });

      return {
        provider: 'CLOUDINARY',
        publicId: result.public_id,
        url: result.secure_url,
        width: result.width ?? null,
        height: result.height ?? null,
        fileSizeBytes: result.bytes ?? sizeBytes,
        mimeType,
      };
    } catch (err) {
      throw new ExternalServiceError(`Cloudinary upload failed: ${err?.message || 'unknown error'}`);
    }
  }

  async deleteImage(publicId) {
    if (!publicId) return { result: 'not_found' };
    const client = this.#getClient();

    try {
      return await client.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true,
      });
    } catch (err) {
      throw new ExternalServiceError(`Cloudinary delete failed: ${err?.message || 'unknown error'}`);
    }
  }
}

export const cloudinaryStorage = new CloudinaryStorageAdapter();
