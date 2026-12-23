import { z } from 'zod';

const maxYear = new Date().getUTCFullYear() + 1;

const baseCarPayloadSchema = z.object({
  brand_id: z.coerce.number().int().positive(),
  category_id: z.coerce.number().int().positive(),
  fuel_type_id: z.coerce.number().int().positive(),
  transmission_type_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(150),
  model: z.string().trim().min(1).max(100),
  variant: z.string().trim().max(100).optional().nullable(),
  manufacturing_year: z.coerce.number().int().min(1980).max(maxYear),
  registration_year: z.coerce.number().int().min(1980).max(maxYear).optional().nullable(),
  mileage_kmpl: z.coerce.number().positive().max(200).optional().nullable(),
  engine_cc: z.coerce.number().int().positive().max(12000).optional().nullable(),
  kilometers_driven: z.coerce.number().int().min(0).max(2000000),
  selling_price: z.coerce.number().positive().max(999999999.99),
  is_negotiable: z.boolean().optional().default(true),
  color: z.string().trim().max(50).optional().nullable(),
  ownership_count: z.coerce.number().int().min(1).max(15).optional().default(1),
  registration_state: z.string().trim().max(60).optional().nullable(),
  registration_city: z.string().trim().max(60).optional().nullable(),
  description: z.string().trim().max(10000).optional().nullable(),
});

function validateRegistrationYear(data, ctx) {
  if (data.registration_year !== null && data.registration_year !== undefined) {
    if (data.registration_year < data.manufacturing_year) {
      ctx.addIssue({
        code: 'custom',
        path: ['registration_year'],
        message: 'registration_year cannot be earlier than manufacturing_year',
      });
    }
  }
}

export const createCarSchema = baseCarPayloadSchema.superRefine(validateRegistrationYear);
export const updateCarSchema = baseCarPayloadSchema.superRefine(validateRegistrationYear);

export const updateCarStatusSchema = z
  .object({
    publication_status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
    availability_status: z.enum(['AVAILABLE', 'SOLD']).optional(),
    is_featured: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.publication_status !== undefined ||
      data.availability_status !== undefined ||
      data.is_featured !== undefined,
    { message: 'At least one status field (publication_status, availability_status, or is_featured) is required' }
  );

export const updateCarDiscountSchema = z
  .object({
    discount_type: z.enum(['AMOUNT', 'PERCENT']).optional().default('AMOUNT'),
    discount_value: z.coerce.number().min(0).max(999999999.99),
  })
  .superRefine((data, ctx) => {
    if (data.discount_type === 'PERCENT' && data.discount_value >= 100) {
      ctx.addIssue({
        code: 'custom',
        path: ['discount_value'],
        message: 'Percentage discount must be strictly less than 100%',
      });
    }
  });

export const carIdParamSchema = z.object({
  carId: z.coerce.number().int().positive(),
});

export const adminCarsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  publication_status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  availability_status: z.enum(['AVAILABLE', 'SOLD']).optional(),
  include_deleted: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  q: z.string().trim().max(80).optional(),
});

const publicCarsFilterShape = {
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
  min_price: z.coerce.number().min(0).optional(),
  max_price: z.coerce.number().min(0).optional(),
  brand_id: z.coerce.number().int().positive().optional(),
  brand: z.string().trim().min(1).max(100).optional(),
  category_id: z.coerce.number().int().positive().optional(),
  category: z.string().trim().min(1).max(100).optional(),
  fuel_type_id: z.coerce.number().int().positive().optional(),
  fuel: z.string().trim().min(1).max(32).optional(),
  transmission_id: z.coerce.number().int().positive().optional(),
  transmission: z.string().trim().min(1).max(32).optional(),
  min_year: z.coerce.number().int().min(1980).max(maxYear).optional(),
  max_year: z.coerce.number().int().min(1980).max(maxYear).optional(),
  max_km: z.coerce.number().int().min(0).optional(),
  featured: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  discounted: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'year_desc', 'km_asc']).optional().default('newest'),
};

function validatePublicFilterRanges(data, ctx) {
  if (data.min_price !== undefined && data.max_price !== undefined && data.max_price < data.min_price) {
    ctx.addIssue({
      code: 'custom',
      path: ['max_price'],
      message: 'max_price must be greater than or equal to min_price',
    });
  }
  if (data.min_year !== undefined && data.max_year !== undefined && data.max_year < data.min_year) {
    ctx.addIssue({
      code: 'custom',
      path: ['max_year'],
      message: 'max_year must be greater than or equal to min_year',
    });
  }
}

export const publicCarsQuerySchema = z
  .object({
    ...publicCarsFilterShape,
    q: z.string().trim().min(1).max(80).optional(),
  })
  .superRefine(validatePublicFilterRanges);

export const searchCarsQuerySchema = z
  .object({
    ...publicCarsFilterShape,
    q: z.string().trim().min(1, 'Search query "q" is required').max(80),
  })
  .superRefine(validatePublicFilterRanges);

export const featuredCarsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).optional().default(8),
});

export const carIdOrSlugParamSchema = z.object({
  carIdOrSlug: z
    .string()
    .trim()
    .min(1)
    .max(180)
    .regex(/^[a-zA-Z0-9-]+$/, 'Invalid car identifier or slug'),
});

export const similarCarsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(8).optional().default(4),
});

function mapPrimaryImage(primaryImage) {
  if (!primaryImage) return null;
  return {
    url: primaryImage.image_url,
    width: primaryImage.width ?? null,
    height: primaryImage.height ?? null,
  };
}

function mapGalleryImages(images = []) {
  return images.map((img) => ({
    id: img.id,
    url: img.image_url,
    width: img.width ?? null,
    height: img.height ?? null,
    isPrimary: Boolean(img.is_primary),
    displayOrder: img.display_order ?? 0,
  }));
}

function mapSharedCarBase(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    model: row.model,
    variant: row.variant ?? null,
    brand: {
      id: row.brand_id,
      name: row.brand_name,
      slug: row.brand_slug ?? null,
    },
    category: {
      id: row.category_id,
      name: row.category_name,
      slug: row.category_slug ?? null,
    },
    fuelType: {
      id: row.fuel_type_id,
      code: row.fuel_type_code ?? null,
      name: row.fuel_type_name,
    },
    transmission: {
      id: row.transmission_type_id,
      code: row.transmission_type_code ?? null,
      name: row.transmission_type_name,
    },
    manufacturingYear: row.manufacturing_year,
    kilometersDriven: row.kilometers_driven,
    sellingPrice: String(row.selling_price),
    originalPrice:
      row.original_price !== null && row.original_price !== undefined ? String(row.original_price) : null,
    discountAmount: Number(row.discount_amount || 0),
    discountPercent: Number(row.discount_percent || 0),
    isNegotiable: Boolean(row.is_negotiable),
    availabilityStatus: row.availability_status,
    isFeatured: Boolean(row.is_featured),
    publishedAt: row.published_at ?? null,
    updatedAt: row.updated_at ?? null,
  };
}

export function toPublicCarDTO(row) {
  if (!row) return null;
  return {
    ...mapSharedCarBase(row),
    primaryImage: mapPrimaryImage(row.primary_image),
  };
}

export function toPublicCarDetailDTO(row) {
  if (!row) return null;
  const images = mapGalleryImages(row.images);
  const primaryFromGallery = images.find((img) => img.isPrimary) || images[0] || null;
  const primaryImage = primaryFromGallery
    ? { url: primaryFromGallery.url, width: primaryFromGallery.width, height: primaryFromGallery.height }
    : mapPrimaryImage(row.primary_image);

  return {
    ...mapSharedCarBase(row),
    registrationYear: row.registration_year ?? null,
    mileageKmpl: row.mileage_kmpl !== null && row.mileage_kmpl !== undefined ? String(row.mileage_kmpl) : null,
    engineCc: row.engine_cc ?? null,
    color: row.color ?? null,
    ownershipCount: row.ownership_count ?? 1,
    registrationState: row.registration_state ?? null,
    registrationCity: row.registration_city ?? null,
    description: row.description ?? null,
    soldAt: row.sold_at ?? null,
    primaryImage,
    images,
  };
}

export function toAdminCarDTO(row) {
  if (!row) return null;
  const base = toPublicCarDetailDTO(row);
  return {
    ...base,
    publicationStatus: row.publication_status,
    createdByAdminId: row.created_by_admin_id ?? null,
    createdAt: row.created_at ?? null,
    updatedAt: row.updated_at ?? null,
    deletedAt: row.deleted_at ?? null,
  };
}
