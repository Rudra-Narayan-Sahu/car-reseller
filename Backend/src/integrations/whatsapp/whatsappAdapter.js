import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { ExternalServiceError } from '../../errors/AppError.js';

export class WhatsAppAdapter {
  constructor({ businessPhone = env.WHATSAPP_BUSINESS_PHONE } = {}) {
    this.businessPhone = businessPhone;
  }

  buildClickToChatUrl({ car, customerName = null, note = null, businessPhone = this.businessPhone }) {
    const phone = String(businessPhone || '').replace(/[^\d]/g, '');
    if (!phone || phone.length < 7) {
      throw new ExternalServiceError('WhatsApp business contact number is not configured');
    }

    const parts = [
      `Hi Autoza, I am interested in the ${car.manufacturing_year} ${car.name} (${car.brand_name}) listed at ${car.selling_price}.`,
      `Ref: ${car.slug}`,
    ];

    if (customerName) parts.push(`Name: ${customerName}`);
    if (note) parts.push(`Note: ${note}`);

    const text = parts.join('\n');
    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

    return {
      whatsappUrl,
      messagePreview: text.slice(0, 500),
    };
  }

  /**
   * Constant-time HMAC-SHA256 verification ready for future WhatsApp Business Cloud API webhooks.
   */
  verifyWebhookSignature(rawBody, signatureHeader, appSecret) {
    if (!rawBody || !signatureHeader || !appSecret) return false;
    const expected = `sha256=${crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex')}`;
    const actualBuf = Buffer.from(String(signatureHeader));
    const expectedBuf = Buffer.from(expected);
    if (actualBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  }
}

export const whatsappAdapter = new WhatsAppAdapter();
