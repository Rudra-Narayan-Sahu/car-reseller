import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { WhatsAppAdapter } from '../../src/integrations/whatsapp/whatsappAdapter.js';

describe('WhatsAppAdapter (Milestone 5)', () => {
  it('builds prefilled wa.me link with encoded vehicle details', () => {
    const adapter = new WhatsAppAdapter({ businessPhone: '+91 98765 43210' });
    const { whatsappUrl, messagePreview } = adapter.buildClickToChatUrl({
      car: {
        manufacturing_year: 2022,
        name: '2022 Hyundai Creta SX',
        brand_name: 'Hyundai',
        kilometers_driven: 24500,
        fuel_type_name: 'Petrol',
        transmission_type_name: 'CVT',
        selling_price: '1250000.00',
        slug: '2022-hyundai-creta-sx-101',
      },
      customerName: 'Aarav',
      note: 'Available for test drive tomorrow?',
    });

    expect(whatsappUrl.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    expect(messagePreview).toContain('Namaste M/S Mahaveer Motors!');
    expect(messagePreview).toContain('2022 Hyundai Creta SX (24,500 km, Petrol, CVT) priced at ₹12,50,000.');
    expect(messagePreview).not.toContain('2022 2022');
    expect(messagePreview).toContain('Ref: 2022-hyundai-creta-sx-101');
    expect(messagePreview).toContain('Name: Aarav');
  });

  it('throws 502 ExternalServiceError if business phone is unconfigured', () => {
    const adapter = new WhatsAppAdapter({ businessPhone: '' });
    expect(() =>
      adapter.buildClickToChatUrl({
        car: { manufacturing_year: 2022, name: 'Creta', brand_name: 'Hyundai', selling_price: '1000', slug: 's' },
      })
    ).toThrow(/not configured/i);
  });

  it('verifies Cloud API webhook HMAC-SHA256 signatures in constant time', () => {
    const adapter = new WhatsAppAdapter({ businessPhone: '919876543210' });
    const secret = 'meta_app_secret_123';
    const rawBody = Buffer.from('{"entry":[]}');
    const validSig = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;

    expect(adapter.verifyWebhookSignature(rawBody, validSig, secret)).toBe(true);
    expect(adapter.verifyWebhookSignature(rawBody, 'sha256=deadbeef', secret)).toBe(false);
    expect(adapter.verifyWebhookSignature(Buffer.from('{"entry":[1]}'), validSig, secret)).toBe(false);
  });
});
