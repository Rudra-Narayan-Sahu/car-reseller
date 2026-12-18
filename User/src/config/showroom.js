import { getSafeWhatsappUrl } from '../utils/security.js';

export const SHOWROOM_INFO = Object.freeze({
  brandName: 'M/S MAHAVEER MOTORS',
  tagline: 'Old Car Sale & Purchase • Pandara, Bhubaneswar',
  proprietor: 'Jilu Prusty',
  address: 'New Cuttack Puri Bypass, Pandara, Bhubaneswar - 751010, Odisha',
  shortAddress: 'New Cuttack Puri Bypass, Pandara, Bhubaneswar - 751010',
  email: 'dkprusty40989@gmail.com',
  phones: [
    { display: '+91 77518 99701', tel: '+917751899701', short: '7751899701' },
    { display: '+91 82492 60969', tel: '+918249260969', short: '8249260969' },
  ],
  whatsappNumber: '917751899701',
  defaultWhatsappMessage:
    'Namaste M/S Mahaveer Motors! I am interested in checking available certified pre-owned cars at your Bhubaneswar showroom.',
});

export function getCommonWhatsappHref(customMessage = SHOWROOM_INFO.defaultWhatsappMessage) {
  const digits = String(import.meta.env.VITE_WHATSAPP_NUMBER || SHOWROOM_INFO.whatsappNumber).replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  const candidate = `https://wa.me/${digits}?text=${encodeURIComponent(customMessage)}`;
  return getSafeWhatsappUrl(candidate);
}
