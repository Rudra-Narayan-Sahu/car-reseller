import { env } from '../../config/env.js';
import { PUBLIC_CACHE_POLICIES } from '../../middlewares/cacheControl.js';
import { attachDebugCacheHeader, sendSuccess } from '../../utils/response.js';
import { catalogService as defaultCatalogService } from './catalog.service.js';

export function createCatalogController(service = defaultCatalogService) {
  return {
    async listCategories(_req, res) {
      const { value, cacheStatus } = await service.getCategories();
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value,
        cacheControl: PUBLIC_CACHE_POLICIES.CATALOG_LOOKUPS,
      });
    },

    async listBrands(req, res) {
      const withCounts = Boolean(req.validated?.query?.with_counts);
      const { value, cacheStatus } = await service.getBrands({ withCounts });
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value,
        cacheControl: withCounts
          ? PUBLIC_CACHE_POLICIES.CAR_LIST
          : PUBLIC_CACHE_POLICIES.CATALOG_LOOKUPS,
      });
    },

    async getFiltersMetadata(_req, res) {
      const { value, cacheStatus } = await service.getFiltersMetadata();
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value,
        cacheControl: PUBLIC_CACHE_POLICIES.CATALOG_LOOKUPS,
      });
    },
  };
}

export const catalogController = createCatalogController();
