import { z } from 'zod';

export const SHOWROOM_SERVICE_OPTIONS = Object.freeze([
  'Buy / Test Drive a Car',
  'Car Re-Finance / Loan',
  'Car Spa, Polish & Service',
  'Sell / Exchange My Car',
]);

export const SHOWROOM_QUERY_STATUSES = Object.freeze(['NEW', 'CONTACTED', 'RESOLVED']);

function stripControlChars(value) {
  if (value === null || value === undefined) return value;
  const cleaned = String(value).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || null;
}

export const createShowroomQuerySchema = z.object({
  customer_name: z.preprocess(
    stripControlChars,
    z.string().min(2, 'Please enter your full name').max(100)
  ),
  customer_phone: z.preprocess(
    stripControlChars,
    z
      .string()
      .min(7, 'Please enter a valid mobile or WhatsApp number')
      .max(20)
      .refine((val) => {
        const digits = val.replace(/[^\d]/g, '');
        return digits.length >= 7 && digits.length <= 15;
      }, 'Mobile number must contain 7 to 15 digits')
  ),
  service_interest: z.enum(SHOWROOM_SERVICE_OPTIONS).optional().default('Buy / Test Drive a Car'),
  car_id: z.coerce.number().int().positive().optional().nullable(),
  message: z.preprocess(stripControlChars, z.string().min(1).max(500).optional().nullable()),
  // Honeypot field: must remain empty when submitted by real visitors
  website: z.string().max(0, 'Invalid enquiry submission').optional().default(''),
});

export const adminShowroomQueriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  status: z.enum(['all', 'NEW', 'CONTACTED', 'RESOLVED']).optional().default('all'),
  search: z.string().trim().max(80).optional(),
});

export const showroomQueryIdParamSchema = z.object({
  queryId: z.coerce.number().int().positive(),
});

export const updateShowroomQueryStatusSchema = z.object({
  status: z.enum(SHOWROOM_QUERY_STATUSES),
});

export function toShowroomQueryDTO(row) {
  if (!row) return null;
  return {
    id: row.id,
    carId: row.car_id ?? null,
    carName: row.car_name ?? null,
    carSlug: row.car_slug ?? null,
    customerName: row.customer_name,
    customerPhoneMasked: row.customer_phone_masked,
    serviceInterest: row.service_interest,
    message: row.message ?? null,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? null,
  };
}
