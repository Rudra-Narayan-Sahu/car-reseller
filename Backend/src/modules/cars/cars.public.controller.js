import { env } from '../../config/env.js';
import { PUBLIC_CACHE_POLICIES } from '../../middlewares/cacheControl.js';
import { attachDebugCacheHeader, sendSuccess } from '../../utils/response.js';
import { publicCarsService as defaultPublicCarsService } from './cars.public.service.js';

export function createPublicCarsController(service = defaultPublicCarsService) {
  return {
    async list(req, res) {
      const { value, cacheStatus } = await service.listPublicCars(req.validated.query);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value.items,
        meta: value.meta,
        cacheControl: PUBLIC_CACHE_POLICIES.CAR_LIST,
      });
    },

    async featured(req, res) {
      const { limit } = req.validated.query;
      const { value, cacheStatus } = await service.getFeaturedCars(limit);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value,
        cacheControl: PUBLIC_CACHE_POLICIES.CAR_FEATURED,
      });
    },

    async search(req, res) {
      const { value, cacheStatus } = await service.listPublicCars(req.validated.query);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value.items,
        meta: value.meta,
        cacheControl: PUBLIC_CACHE_POLICIES.CAR_LIST,
      });
    },

    async detail(req, res) {
      const { carIdOrSlug } = req.validated.params;
      const { value, cacheStatus } = await service.getCarDetail(carIdOrSlug);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value,
        cacheControl: PUBLIC_CACHE_POLICIES.CAR_DETAIL,
      });
    },

    async similar(req, res) {
      const { carId } = req.validated.params;
      const { limit } = req.validated.query;
      const { value, cacheStatus } = await service.getSimilarCars({ carId, limit });
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value,
        cacheControl: PUBLIC_CACHE_POLICIES.CAR_SIMILAR,
      });
    },
  };
}

export const publicCarsController = createPublicCarsController();
