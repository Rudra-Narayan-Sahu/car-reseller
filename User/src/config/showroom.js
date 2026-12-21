import { formatINR, formatKm } from '../utils/formatters.js';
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
  mapUrl: 'https://maps.app.goo.gl/vHZ2voarevsmXBYz5',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s20.3349742,85.8832342!6i17',
  socialLinks: Object.freeze({
    instagram: 'https://www.instagram.com/motor.mahaveer/',
    facebook: 'https://www.facebook.com/share/1CDoM2gW8L/',
  }),
  defaultWhatsappMessage:
    'Namaste M/S Mahaveer Motors! I am interested in checking available certified pre-owned cars at your Bhubaneswar showroom.',
});

export function getCommonWhatsappHref(customMessage = SHOWROOM_INFO.defaultWhatsappMessage) {
  const digits = String(import.meta.env.VITE_WHATSAPP_NUMBER || SHOWROOM_INFO.whatsappNumber).replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  const candidate = `https://wa.me/${digits}?text=${encodeURIComponent(customMessage)}`;
  return getSafeWhatsappUrl(candidate);
}

export function getCarWhatsappHref(car) {
  if (!car) return null;
  const yearStr = car.manufacturingYear ? String(car.manufacturingYear) : '';
  const rawName = String(car.name || 'Vehicle').trim();
  const title = yearStr && !rawName.startsWith(yearStr) ? `${yearStr} ${rawName}` : rawName;

  const specBits = [];
  if (Number.isFinite(Number(car.kilometersDriven))) {
    specBits.push(formatKm(car.kilometersDriven));
  }
  if (car.fuelType?.name) specBits.push(car.fuelType.name);
  if (car.transmission?.name) specBits.push(car.transmission.name);

  const specSuffix = specBits.length > 0 ? ` (${specBits.join(', ')})` : '';
  const priceDisplay = car.sellingPrice ? formatINR(car.sellingPrice) : 'listed price';
  const ref = car.slug || car.id;

  const lines = [
    `Namaste M/S Mahaveer Motors! I am interested in the ${title}${specSuffix} priced at ${priceDisplay}.`,
    ref ? `Ref: ${ref}` : null,
    'Please share availability & inspection details.',
  ].filter(Boolean);

  return getCommonWhatsappHref(lines.join('\n'));
}
