import { env } from '../../config/env.js';
import { PUBLIC_CACHE_POLICIES } from '../../middlewares/cacheControl.js';
import { attachDebugCacheHeader, sendSuccess } from '../../utils/response.js';
import { homeService as defaultHomeService } from './home.service.js';

export function createHomeController(service = defaultHomeService) {
  return {
    async index(_req, res) {
      const { value, cacheStatus } = await service.getHomeBundle();
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, {
        data: value,
        cacheControl: PUBLIC_CACHE_POLICIES.HOME_BUNDLE,
      });
    },
  };
}

export const homeController = createHomeController();
