import { z } from 'zod';

export const createWhatsappInquirySchema = z.object({
  car_id: z.coerce.number().int().positive(),
  customer_name: z.string().trim().min(1).max(100).optional().nullable(),
  customer_phone: z.string().trim().min(7).max(20).optional().nullable(),
  note: z.string().trim().min(1).max(300).optional().nullable(),
});

export const adminInquiriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  car_id: z.coerce.number().int().positive().optional(),
});

export function maskPhone(phone) {
  if (!phone) return null;
  const digits = String(phone).replace(/[^\d]/g, '');
  if (digits.length < 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function toInquiryDTO(row) {
  return {
    id: row.id,
    carId: row.car_id ?? null,
    carName: row.car_name ?? null,
    carSlug: row.car_slug ?? null,
    channel: row.channel,
    customerName: row.customer_name ?? null,
    customerPhoneMasked: row.customer_phone_masked ?? null,
    messagePreview: row.message_preview ?? null,
    status: row.status,
    createdAt: row.created_at,
  };
}
