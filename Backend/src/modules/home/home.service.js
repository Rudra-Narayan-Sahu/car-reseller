import { CACHE_NAMESPACES, CACHE_TTLS, cacheKeys } from '../../cache/cacheKeys.js';
import { cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { carsRepository as defaultCarsRepository } from '../cars/cars.repository.js';
import { toPublicCarDTO } from '../cars/cars.schema.js';
import { catalogRepository as defaultCatalogRepository } from '../catalog/catalog.repository.js';
import { toBrandDTO, toCategoryDTO, toLookupTypeDTO } from '../catalog/catalog.schema.js';

export function createHomeService({
  db = defaultDb,
  catalogRepo = defaultCatalogRepository,
  carsRepo = defaultCarsRepository,
  cache = defaultCacheManager,
} = {}) {
  return {
    async getHomeBundle() {
      const [carsNs, catalogNs] = await Promise.all([
        cache.getNamespaceVersion(CACHE_NAMESPACES.CARS),
        cache.getNamespaceVersion(CACHE_NAMESPACES.CATALOG),
      ]);

      const key = carsNs && catalogNs ? cacheKeys.homeBundle(carsNs, catalogNs) : null;

      return cache.getOrSet(key, CACHE_TTLS.HOME_BUNDLE, async () => {
        const [
          categoriesRows,
          brandsRows,
          fuelRows,
          transmissionRows,
          featuredRows,
          latestResult,
          discountedResult,
        ] = await Promise.all([
          catalogRepo.findAllCategories(db, { activeOnly: true }),
          catalogRepo.findAllBrands(db, { activeOnly: true, withCounts: true }),
          catalogRepo.findAllFuelTypes(db),
          catalogRepo.findAllTransmissionTypes(db),
          carsRepo.findFeaturedCars(db, 8),
          carsRepo.findPublicCars(db, {}, { limit: 8, offset: 0, sort: 'newest' }),
          carsRepo.findPublicCars(db, { discounted: true }, { limit: 8, offset: 0, sort: 'newest' }),
        ]);

        const categories = categoriesRows.map(toCategoryDTO);
        const brandsWithCounts = brandsRows.map(toBrandDTO);
        const fuelTypes = fuelRows.map(toLookupTypeDTO);
        const transmissionTypes = transmissionRows.map(toLookupTypeDTO);

        return {
          metadata: {
            categories,
            brands: brandsWithCounts,
            fuelTypes,
            transmissionTypes,
          },
          brandsWithCounts,
          featuredCars: featuredRows.map(toPublicCarDTO),
          latestCars: (latestResult.rows || []).map(toPublicCarDTO),
          discountedCars: (discountedResult.rows || []).map(toPublicCarDTO),
          totalAvailable: Number(latestResult.total ?? latestResult.rows?.length ?? 0),
        };
      });
    },
  };
}

export const homeService = createHomeService();
