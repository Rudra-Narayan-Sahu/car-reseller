import { z } from 'zod';

export const brandsQuerySchema = z.object({
  with_counts: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export function toCategoryDTO(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    displayOrder: row.display_order ?? 0,
  };
}

export function toBrandDTO(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    logoUrl: row.logo_url ?? null,
    ...(row.available_count !== undefined ? { availableCount: Number(row.available_count) } : {}),
  };
}

export function toLookupTypeDTO(row) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
  };
}
