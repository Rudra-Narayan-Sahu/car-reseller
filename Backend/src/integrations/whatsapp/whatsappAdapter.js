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

    const yearStr = car.manufacturing_year ? String(car.manufacturing_year) : '';
    const rawName = String(car.name || 'Vehicle').trim();
    const title = yearStr && !rawName.startsWith(yearStr) ? `${yearStr} ${rawName}` : rawName;

    const specBits = [];
    if (car.kilometers_driven !== undefined && car.kilometers_driven !== null && Number.isFinite(Number(car.kilometers_driven))) {
      specBits.push(`${new Intl.NumberFormat('en-IN').format(Number(car.kilometers_driven))} km`);
    }
    if (car.fuel_type_name) specBits.push(car.fuel_type_name);
    if (car.transmission_type_name) specBits.push(car.transmission_type_name);

    const specSuffix = specBits.length > 0 ? ` (${specBits.join(', ')})` : '';
    const numericPrice = Number(car.selling_price);
    const priceDisplay =
      Number.isFinite(numericPrice) && numericPrice > 0
        ? `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(numericPrice)}`
        : String(car.selling_price || '');

    const parts = [
      `Namaste M/S Mahaveer Motors! I am interested in the ${title}${specSuffix} priced at ${priceDisplay}.`,
      `Ref: ${car.slug}`,
    ];

    if (customerName) parts.push(`Name: ${customerName}`);
    if (note) {
      parts.push(`Note: ${note}`);
    } else {
      parts.push('Please share availability & inspection details.');
    }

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
