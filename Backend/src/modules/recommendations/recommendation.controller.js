import { env } from '../../config/env.js';
import { PUBLIC_CACHE_POLICIES } from '../../middlewares/cacheControl.js';
import { attachDebugCacheHeader, sendSuccess } from '../../utils/response.js';
import { recommendationService as defaultRecommendationService } from './recommendation.service.js';

export function createRecommendationController(service = defaultRecommendationService) {
  return {
    async recommend(req, res) {
      const { value, cacheStatus } = await service.getRecommendations(req.validated.query);
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value.items,
        meta: {
          isFallback: value.isFallback,
          count: value.items.length,
        },
        cacheControl: PUBLIC_CACHE_POLICIES.RECOMMENDATIONS,
      });
    },
  };
}

export const recommendationController = createRecommendationController();
