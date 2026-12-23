import { bloomRegistry as defaultBloomRegistry } from '../../cache/bloomRegistry.js';
import { CACHE_NAMESPACES, CACHE_TTLS, cacheKeys } from '../../cache/cacheKeys.js';
import { CacheManager, cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { NotFoundError } from '../../errors/AppError.js';
import { buildPaginationMeta, normalizePagination } from '../../utils/pagination.js';
import { carsRepository as defaultCarsRepository } from './cars.repository.js';
import { toPublicCarDTO, toPublicCarDetailDTO } from './cars.schema.js';

function mapQueryToFilters(query) {
  return {
    minPrice: query.min_price,
    maxPrice: query.max_price,
    brandId: query.brand_id,
    brandSlug: query.brand,
    categoryId: query.category_id,
    categorySlug: query.category,
    fuelTypeId: query.fuel_type_id,
    fuelCode: query.fuel,
    transmissionId: query.transmission_id,
    transmissionCode: query.transmission,
    minYear: query.min_year,
    maxYear: query.max_year,
    maxKm: query.max_km,
    featured: query.featured,
    discounted: query.discounted,
    q: query.q,
  };
}

export function createPublicCarsService({
  db = defaultDb,
  carsRepo = defaultCarsRepository,
  cache = defaultCacheManager,
  bloom = defaultBloomRegistry,
} = {}) {
  return {
    async listPublicCars(query) {
      const pagination = normalizePagination({ page: query.page, limit: query.limit, maxLimit: 50 });
      const sort = query.sort || 'newest';
      const filters = mapQueryToFilters(query);

      if (
        !bloom.mightContainBrand({ brandSlug: filters.brandSlug, brandId: filters.brandId }) ||
        !bloom.mightContainCategory({ categorySlug: filters.categorySlug, categoryId: filters.categoryId })
      ) {
        return {
          value: {
            items: [],
            meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total: 0 }),
          },
          cacheStatus: 'BLOOM_FILTER',
        };
      }

      const carsNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS);
      bloom.ensureCarsNamespaceFresh(carsNs);
      const cacheKey = carsNs
        ? cacheKeys.carList(carsNs, CacheManager.hashParams({ ...query, page: pagination.page, limit: pagination.limit, sort }))
        : null;

      return cache.getOrSet(cacheKey, CACHE_TTLS.CAR_LIST, async () => {
        const { rows, total } = await carsRepo.findPublicCars(db, filters, {
          ...pagination,
          sort,
        });

        return {
          items: rows.map(toPublicCarDTO),
          meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
        };
      });
    },

    async getFeaturedCars(limit = 8) {
      const carsNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS);
      bloom.ensureCarsNamespaceFresh(carsNs);
      const cacheKey = carsNs ? cacheKeys.featuredCars(carsNs, limit) : null;

      return cache.getOrSet(cacheKey, CACHE_TTLS.CAR_FEATURED, async () => {
        const rows = await carsRepo.findFeaturedCars(db, limit);
        return rows.map(toPublicCarDTO);
      });
    },

    async getCarDetail(carIdOrSlug) {
      if (!bloom.mightContainCar(carIdOrSlug)) {
        throw new NotFoundError('Car not found');
      }

      const carsNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS);
      bloom.ensureCarsNamespaceFresh(carsNs);
      const cacheKey = carsNs ? cacheKeys.carDetail(carIdOrSlug, carsNs) : null;

      const result = await cache.getOrSet(cacheKey, CACHE_TTLS.CAR_DETAIL, async () => {
        const car = await carsRepo.findPublicCarByIdOrSlug(db, carIdOrSlug);
        return car ? toPublicCarDetailDTO(car) : null;
      });

      if (!result.value) {
        throw new NotFoundError('Car not found');
      }

      return result;
    },

    async getSimilarCars({ carId, limit = 4 }) {
      const canonicalId = Number(carId);
      if (!bloom.mightContainCar(canonicalId)) {
        throw new NotFoundError('Car not found');
      }

      const carsNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.CARS);
      bloom.ensureCarsNamespaceFresh(carsNs);
      const cacheKey = carsNs ? cacheKeys.similarCars(canonicalId, carsNs, limit) : null;

      const result = await cache.getOrSet(cacheKey, CACHE_TTLS.CAR_SIMILAR, async () => {
        const parentCar = await carsRepo.findPublicCarByIdOrSlug(db, canonicalId);
        if (!parentCar) return null;

        const rows = await carsRepo.findSimilarCars(db, {
          carId: parentCar.id,
          categoryId: parentCar.category_id,
          sellingPrice: parentCar.selling_price,
          limit,
        });
        return rows.map(toPublicCarDTO);
      });

      if (!result.value) {
        throw new NotFoundError('Car not found');
      }

      return result;
    },
  };
}

export const publicCarsService = createPublicCarsService();
