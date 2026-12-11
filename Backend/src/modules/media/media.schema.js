import { z } from 'zod';

export const carIdParamSchema = z.object({
  carId: z.coerce.number().int().positive(),
});

export const imageIdParamSchema = z.object({
  imageId: z.coerce.number().int().positive(),
});

export const carImageParamsSchema = z.object({
  carId: z.coerce.number().int().positive(),
  imageId: z.coerce.number().int().positive(),
});

export const uploadImagesBodySchema = z
  .object({
    set_primary_index: z.coerce.number().int().min(0).max(9).optional(),
  })
  .optional()
  .default({});

export function toCarImageDTO(row) {
  if (!row) return null;
  return {
    id: row.id,
    carId: row.car_id,
    url: row.image_url,
    width: row.width ?? null,
    height: row.height ?? null,
    isPrimary: Boolean(row.is_primary),
    displayOrder: row.display_order ?? 0,
  };
}
