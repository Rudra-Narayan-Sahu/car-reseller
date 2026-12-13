import { z } from 'zod';

const maxYear = new Date().getUTCFullYear() + 1;

export const recommendationsQuerySchema = z.object({
  budget: z.coerce.number().positive().max(999999999.99).optional(),
  fuel_type_id: z.coerce.number().int().positive().optional(),
  fuel: z.string().trim().min(1).max(32).optional(),
  category_id: z.coerce.number().int().positive().optional(),
  category: z.string().trim().min(1).max(100).optional(),
  transmission_id: z.coerce.number().int().positive().optional(),
  transmission: z.string().trim().min(1).max(32).optional(),
  min_year: z.coerce.number().int().min(1980).max(maxYear).optional(),
  max_km: z.coerce.number().int().min(0).optional(),
  limit: z.coerce.number().int().min(1).max(12).optional().default(6),
});
