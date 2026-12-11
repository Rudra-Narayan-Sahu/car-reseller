import { CACHE_NAMESPACES, CACHE_TTLS, cacheKeys } from '../../cache/cacheKeys.js';
import { cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { catalogRepository as defaultCatalogRepository } from './catalog.repository.js';
import { toBrandDTO, toCategoryDTO, toLookupTypeDTO } from './catalog.schema.js';

export function createCatalogService({
  db = defaultDb,
  catalogRepo = defaultCatalogRepository,
  cache = defaultCacheManager,
} = {}) {
  return {
    async getCategories() {
      const catalogNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.CATALOG);
      const key = catalogNs ? cacheKeys.catalogLookups(catalogNs, 'categories') : null;

      return cache.getOrSet(key, CACHE_TTLS.CATALOG_LOOKUPS, async () => {
        const rows = await catalogRepo.findAllCategories(db, { activeOnly: true });
        return rows.map(toCategoryDTO);
      });
    },

    async getBrands({ withCounts = false } = {}) {
      const [catalogNs, carsNs] = await Promise.all([
        cache.getNamespaceVersion(CACHE_NAMESPACES.CATALOG),
        withCounts ? cache.getNamespaceVersion(CACHE_NAMESPACES.CARS) : Promise.resolve(null),
      ]);

      let key = null;
      if (catalogNs) {
        key = withCounts && carsNs
          ? cacheKeys.catalogLookups(`${catalogNs}:cars${carsNs}`, 'brands_counts')
          : cacheKeys.catalogLookups(catalogNs, 'brands');
      }

      const ttl = withCounts ? CACHE_TTLS.CAR_LIST : CACHE_TTLS.CATALOG_LOOKUPS;

      return cache.getOrSet(key, ttl, async () => {
        const rows = await catalogRepo.findAllBrands(db, { activeOnly: true, withCounts });
        return rows.map(toBrandDTO);
      });
    },

    async getFiltersMetadata() {
      const catalogNs = await cache.getNamespaceVersion(CACHE_NAMESPACES.CATALOG);
      const key = catalogNs ? cacheKeys.catalogLookups(catalogNs, 'all_filters') : null;

      return cache.getOrSet(key, CACHE_TTLS.CATALOG_LOOKUPS, async () => {
        const [categories, brands, fuelTypes, transmissionTypes] = await Promise.all([
          catalogRepo.findAllCategories(db, { activeOnly: true }),
          catalogRepo.findAllBrands(db, { activeOnly: true, withCounts: false }),
          catalogRepo.findAllFuelTypes(db),
          catalogRepo.findAllTransmissionTypes(db),
        ]);

        return {
          categories: categories.map(toCategoryDTO),
          brands: brands.map(toBrandDTO),
          fuelTypes: fuelTypes.map(toLookupTypeDTO),
          transmissionTypes: transmissionTypes.map(toLookupTypeDTO),
        };
      });
    },
  };
}

export const catalogService = createCatalogService();
