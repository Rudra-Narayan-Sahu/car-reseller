import { env } from '../../config/env.js';
import { attachDebugCacheHeader, sendSuccess } from '../../utils/response.js';
import { publicCarsService as defaultPublicCarsService } from './cars.public.service.js';

export function createPublicCarsController(service = defaultPublicCarsService) {
  return {
    async list(req, res) {
      const { value, cacheStatus } = await service.listPublicCars(req.validated.query);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, { data: value.items, meta: value.meta });
    },

    async featured(req, res) {
      const { limit } = req.validated.query;
      const { value, cacheStatus } = await service.getFeaturedCars(limit);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, { data: value });
    },

    async search(req, res) {
      const { value, cacheStatus } = await service.listPublicCars(req.validated.query);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, { data: value.items, meta: value.meta });
    },

    async detail(req, res) {
      const { carIdOrSlug } = req.validated.params;
      const { value, cacheStatus } = await service.getCarDetail(carIdOrSlug);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, { data: value });
    },

    async similar(req, res) {
      const { carId } = req.validated.params;
      const { limit } = req.validated.query;
      const { value, cacheStatus } = await service.getSimilarCars({ carId, limit });
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, { data: value });
    },
  };
}

export const publicCarsController = createPublicCarsController();
