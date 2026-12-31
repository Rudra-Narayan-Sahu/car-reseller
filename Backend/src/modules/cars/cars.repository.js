import { db } from '../../config/database.js';
import { mediaRepository } from '../media/media.repository.js';

export const CAR_SORT_MAP = Object.freeze({
  newest: [
    { column: 'c.published_at', order: 'desc' },
    { column: 'c.id', order: 'desc' },
  ],
  price_asc: [
    { column: 'c.selling_price', order: 'asc' },
    { column: 'c.id', order: 'asc' },
  ],
  price_desc: [
    { column: 'c.selling_price', order: 'desc' },
    { column: 'c.id', order: 'desc' },
  ],
  year_desc: [
    { column: 'c.manufacturing_year', order: 'desc' },
    { column: 'c.id', order: 'desc' },
  ],
  km_asc: [
    { column: 'c.kilometers_driven', order: 'asc' },
    { column: 'c.id', order: 'asc' },
  ],
});

const PUBLIC_LIST_COLUMNS = [
  'c.id',
  'c.slug',
  'c.name',
  'c.model',
  'c.variant',
  'c.manufacturing_year',
  'c.kilometers_driven',
  'c.selling_price',
  'c.original_price',
  'c.discount_amount',
  'c.discount_percent',
  'c.is_negotiable',
  'c.availability_status',
  'c.is_featured',
  'c.published_at',
  'c.updated_at',
  'b.id as brand_id',
  'b.name as brand_name',
  'b.slug as brand_slug',
  'cat.id as category_id',
  'cat.name as category_name',
  'cat.slug as category_slug',
  'ft.id as fuel_type_id',
  'ft.code as fuel_type_code',
  'ft.name as fuel_type_name',
  'tt.id as transmission_type_id',
  'tt.code as transmission_type_code',
  'tt.name as transmission_type_name',
];

const PUBLIC_DETAIL_COLUMNS = [
  ...PUBLIC_LIST_COLUMNS,
  'c.registration_year',
  'c.mileage_kmpl',
  'c.engine_cc',
  'c.color',
  'c.ownership_count',
  'c.registration_state',
  'c.registration_city',
  'c.description',
  'c.sold_at',
];

function joinLookups(qb) {
  return qb
    .innerJoin('car_brands as b', 'c.brand_id', 'b.id')
    .innerJoin('car_categories as cat', 'c.category_id', 'cat.id')
    .innerJoin('fuel_types as ft', 'c.fuel_type_id', 'ft.id')
    .innerJoin('transmission_types as tt', 'c.transmission_type_id', 'tt.id');
}

function applyPublicAvailableGate(qb) {
  return qb
    .where('c.publication_status', 'PUBLISHED')
    .andWhere('c.availability_status', 'AVAILABLE')
    .whereNull('c.deleted_at');
}

export function escapeLikePattern(value) {
  return String(value || '')
    .trim()
    .replace(/[\\%_]/g, '\\$&');
}

export function applyPublicFilters(qb, filters = {}) {
  applyPublicAvailableGate(qb);

  if (filters.featured === true) qb.andWhere('c.is_featured', true);
  if (filters.discounted === true) qb.andWhere('c.discount_amount', '>', 0);
  if (filters.minPrice !== undefined) qb.andWhere('c.selling_price', '>=', filters.minPrice);
  if (filters.maxPrice !== undefined) qb.andWhere('c.selling_price', '<=', filters.maxPrice);

  if (filters.brandId !== undefined) qb.andWhere('c.brand_id', filters.brandId);
  if (filters.brandSlug) qb.andWhere('b.slug', filters.brandSlug);

  if (filters.categoryId !== undefined) qb.andWhere('c.category_id', filters.categoryId);
  if (filters.categorySlug) qb.andWhere('cat.slug', filters.categorySlug);

  if (filters.fuelTypeId !== undefined) qb.andWhere('c.fuel_type_id', filters.fuelTypeId);
  if (filters.fuelCode) qb.andWhere('ft.code', filters.fuelCode.toUpperCase());

  if (filters.transmissionId !== undefined) qb.andWhere('c.transmission_type_id', filters.transmissionId);
  if (filters.transmissionCode) qb.andWhere('tt.code', filters.transmissionCode.toUpperCase());

  if (filters.minYear !== undefined) qb.andWhere('c.manufacturing_year', '>=', filters.minYear);
  if (filters.maxYear !== undefined) qb.andWhere('c.manufacturing_year', '<=', filters.maxYear);
  if (filters.maxKm !== undefined) qb.andWhere('c.kilometers_driven', '<=', filters.maxKm);

  if (filters.q) {
    const escaped = escapeLikePattern(filters.q);
    if (escaped) {
      const pattern = `%${escaped}%`;
      qb.andWhere(function searchClause() {
        this.where('c.name', 'like', pattern)
          .orWhere('c.model', 'like', pattern)
          .orWhere('c.variant', 'like', pattern)
          .orWhere('b.name', 'like', pattern);
      });
    }
  }

  return qb;
}

async function attachPrimaryImages(executor, cars) {
  if (!cars || cars.length === 0) return [];
  const carIds = cars.map((car) => car.id);
  const images = await mediaRepository.findPrimaryImagesByCarIds(executor, carIds);
  const imageByCarId = new Map(images.map((img) => [img.car_id, img]));

  return cars.map((car) => ({
    ...car,
    primary_image: imageByCarId.get(car.id) || null,
  }));
}

export const carsRepository = {
  buildPublicListQuery(executor = db, filters = {}, { sort = 'newest', limit = 12, offset = 0 } = {}) {
    const orderBy = CAR_SORT_MAP[sort] || CAR_SORT_MAP.newest;
    const qb = joinLookups(executor('cars as c')).select(PUBLIC_LIST_COLUMNS);
    applyPublicFilters(qb, filters);
    for (const clause of orderBy) {
      qb.orderBy(clause.column, clause.order);
    }
    return qb.limit(limit).offset(offset);
  },

  async findPublicCars(executor = db, filters = {}, { limit = 12, offset = 0, sort = 'newest' } = {}) {
    const countQb = joinLookups(executor('cars as c'));
    applyPublicFilters(countQb, filters);

    const [countRow, rows] = await Promise.all([
      countQb.count('c.id as total').first(),
      this.buildPublicListQuery(executor, filters, { sort, limit, offset }),
    ]);

    const hydrated = await attachPrimaryImages(executor, rows);
    return {
      rows: hydrated,
      total: Number(countRow?.total || 0),
    };
  },

  async findFeaturedCars(executor = db, limit = 8) {
    const qb = joinLookups(executor('cars as c')).select(PUBLIC_LIST_COLUMNS);
    applyPublicAvailableGate(qb)
      .andWhere('c.is_featured', true)
      .orderBy('c.published_at', 'desc')
      .orderBy('c.id', 'desc')
      .limit(limit);

    const rows = await qb;
    return attachPrimaryImages(executor, rows);
  },

  async findAllAvailableForRecommendations(executor = db) {
    const qb = joinLookups(executor('cars as c')).select(PUBLIC_LIST_COLUMNS);
    applyPublicAvailableGate(qb).orderBy('c.published_at', 'desc').orderBy('c.id', 'desc');
    const rows = await qb;
    return attachPrimaryImages(executor, rows);
  },

  /**
   * Direct public detail lookup: allows BOTH AVAILABLE and SOLD cars when PUBLISHED & not deleted,
   * so shared links render a clear SOLD banner while DRAFT and ARCHIVED remain hidden (null -> 404).
   */
  async findPublicCarByIdOrSlug(executor = db, idOrSlug) {
    const isNumericId = /^\d+$/.test(String(idOrSlug));
    const qb = joinLookups(executor('cars as c'))
      .select(PUBLIC_DETAIL_COLUMNS)
      .where('c.publication_status', 'PUBLISHED')
      .whereNull('c.deleted_at');

    if (isNumericId) {
      const numericId = Number(idOrSlug);
      qb.andWhere('c.id', numericId);
      const [car, images] = await Promise.all([
        qb.first(),
        mediaRepository.findImagesByCarId(executor, numericId),
      ]);
      return car ? { ...car, images } : null;
    }

    qb.andWhere('c.slug', String(idOrSlug));
    const car = await qb.first();
    if (!car) return null;

    const images = await mediaRepository.findImagesByCarId(executor, car.id);
    return { ...car, images };
  },

  async findSimilarCars(executor = db, { carId, categoryId, sellingPrice, limit = 4 }) {
    const numericPrice = Number(sellingPrice);
    const minPrice = Math.max(0, numericPrice * 0.75);
    const maxPrice = numericPrice * 1.25;

    const qb = joinLookups(executor('cars as c')).select(PUBLIC_LIST_COLUMNS);
    applyPublicAvailableGate(qb)
      .andWhereNot('c.id', carId)
      .andWhere('c.category_id', categoryId)
      .andWhereBetween('c.selling_price', [minPrice, maxPrice])
      .orderByRaw('ABS(c.selling_price - ?) ASC', [numericPrice])
      .orderBy('c.published_at', 'desc')
      .limit(limit);

    const rows = await qb;
    return attachPrimaryImages(executor, rows);
  },

  async findPublishedCarIdentifiers(executor = db) {
    return executor('cars')
      .select('id', 'slug')
      .where('publication_status', 'PUBLISHED')
      .whereNull('deleted_at');
  },

  async findPublishedCarsForSitemap(executor = db) {
    return executor('cars')
      .select('id', 'slug', 'updated_at', 'published_at', 'availability_status')
      .where('publication_status', 'PUBLISHED')
      .andWhere('availability_status', 'AVAILABLE')
      .whereNull('deleted_at')
      .orderBy('updated_at', 'desc')
      .orderBy('id', 'desc');
  },

  async findByIdForUpdate(trx, carId) {
    return trx('cars').where({ id: carId }).forUpdate().first();
  },

  async findAdminCarById(executor = db, carId, { skipImages = false } = {}) {
    const carPromise = joinLookups(executor('cars as c'))
      .select(
        'c.*',
        'b.name as brand_name',
        'b.slug as brand_slug',
        'cat.name as category_name',
        'cat.slug as category_slug',
        'ft.code as fuel_type_code',
        'ft.name as fuel_type_name',
        'tt.code as transmission_type_code',
        'tt.name as transmission_type_name'
      )
      .where('c.id', carId)
      .first();

    if (skipImages) {
      const car = await carPromise;
      return car ? { ...car, images: [] } : null;
    }

    const [car, images] = await Promise.all([
      carPromise,
      mediaRepository.findImagesByCarId(executor, carId),
    ]);
    return car ? { ...car, images } : null;
  },

  async findAdminCars(executor = db, filters = {}, { limit = 20, offset = 0 } = {}) {
    const applyAdminFilters = (qb) => {
      if (!filters.includeDeleted) {
        qb.whereNull('c.deleted_at');
      }
      if (filters.publicationStatus) qb.andWhere('c.publication_status', filters.publicationStatus);
      if (filters.availabilityStatus) qb.andWhere('c.availability_status', filters.availabilityStatus);
      if (filters.q) {
        const escaped = escapeLikePattern(filters.q);
        if (escaped) {
          const pattern = `%${escaped}%`;
          qb.andWhere(function searchClause() {
            this.where('c.name', 'like', pattern)
              .orWhere('c.model', 'like', pattern)
              .orWhere('b.name', 'like', pattern);
          });
        }
      }
      return qb;
    };

    const countQb = applyAdminFilters(joinLookups(executor('cars as c')));
    const listQb = applyAdminFilters(joinLookups(executor('cars as c')))
      .select(
        'c.id',
        'c.slug',
        'c.name',
        'c.model',
        'c.variant',
        'c.manufacturing_year',
        'c.kilometers_driven',
        'c.selling_price',
        'c.original_price',
        'c.discount_amount',
        'c.discount_percent',
        'c.publication_status',
        'c.availability_status',
        'c.is_featured',
        'c.published_at',
        'c.sold_at',
        'c.created_at',
        'c.updated_at',
        'c.deleted_at',
        'b.name as brand_name',
        'cat.name as category_name',
        'ft.name as fuel_type_name',
        'tt.name as transmission_type_name'
      )
      .orderBy('c.updated_at', 'desc')
      .orderBy('c.id', 'desc')
      .limit(limit)
      .offset(offset);

    const [countRow, rows] = await Promise.all([countQb.count('c.id as total').first(), listQb]);
    const hydrated = await attachPrimaryImages(executor, rows);
    return {
      rows: hydrated,
      total: Number(countRow?.total || 0),
    };
  },

  async createCar(trx, data) {
    const [insertedId] = await trx('cars').insert(data);
    return this.findAdminCarById(trx, insertedId, { skipImages: true });
  },

  async updateCar(trx, carId, data) {
    await trx('cars').where({ id: carId }).update(data);
    return this.findAdminCarById(trx, carId);
  },

  async softDeleteCar(trx, carId) {
    return trx('cars').where({ id: carId }).update({
      publication_status: 'ARCHIVED',
      is_featured: false,
      deleted_at: trx.fn.now(3),
    });
  },
};
