import { describe, expect, it, vi } from 'vitest';
import { CloudinaryStorageAdapter } from '../../src/integrations/storage/cloudinaryStorage.js';
import { bufferToBase64DataUri, validateImageBuffer } from '../../src/integrations/storage/storageAdapter.js';

// Minimal valid 1x1 PNG binary (magic bytes + IHDR/IDAT/IEND)
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

describe('Cloudinary Base64 Data URI Storage Adapter', () => {
  it('validates PNG magic bytes and formats Base64 Data URI', async () => {
    const meta = await validateImageBuffer(VALID_PNG_BUFFER);
    expect(meta.mimeType).toBe('image/png');
    expect(meta.ext).toBe('png');

    const dataUri = bufferToBase64DataUri(VALID_PNG_BUFFER, meta.mimeType);
    expect(dataUri.startsWith('data:image/png;base64,')).toBe(true);
    expect(dataUri).toBe(`data:image/png;base64,${VALID_PNG_BUFFER.toString('base64')}`);
  });

  it('rejects spoofed text/SVG payloads with 415 UnsupportedMediaError', async () => {
    const fakeJpg = Buffer.from('<svg onload="alert(1)"></svg>', 'utf8');
    await expect(validateImageBuffer(fakeJpg)).rejects.toMatchObject({
      statusCode: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
    });
  });

  it('rejects files larger than 5MB with 413 PayloadTooLargeError', async () => {
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 1, 0x00);
    await expect(validateImageBuffer(oversized)).rejects.toMatchObject({
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
    });
  });

  it('uploads buffer as Base64 Data URI to Cloudinary and returns normalized metadata', async () => {
    const uploadMock = vi.fn().mockResolvedValue({
      public_id: 'autoza/cars/42/img_abc',
      secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/autoza/cars/42/img_abc.png',
      width: 1200,
      height: 800,
      bytes: 102400,
    });

    const adapter = new CloudinaryStorageAdapter({
      client: { uploader: { upload: uploadMock, destroy: vi.fn() } },
    });

    const result = await adapter.uploadImage({
      buffer: VALID_PNG_BUFFER,
      folder: 'autoza/cars/42',
    });

    expect(uploadMock).toHaveBeenCalledTimes(1);
    const [uploadedPayload, uploadOptions] = uploadMock.mock.calls[0];
    expect(uploadedPayload).toBe(`data:image/png;base64,${VALID_PNG_BUFFER.toString('base64')}`);
    expect(uploadOptions).toMatchObject({ folder: 'autoza/cars/42', resource_type: 'image' });

    expect(result).toEqual({
      provider: 'CLOUDINARY',
      publicId: 'autoza/cars/42/img_abc',
      url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/autoza/cars/42/img_abc.png',
      width: 1200,
      height: 800,
      fileSizeBytes: 102400,
      mimeType: 'image/png',
    });
  });
});
