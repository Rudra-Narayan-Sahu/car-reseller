import { env } from '../../config/env.js';
import { attachDebugCacheHeader, sendSuccess } from '../../utils/response.js';
import { dashboardService as defaultDashboardService } from './dashboard.service.js';

export function createDashboardController(service = defaultDashboardService) {
  return {
    async getDashboard(_req, res) {
      const { value, cacheStatus } = await service.getSummary();
      attachDebugCacheHeader(res, cacheStatus, env.IS_PRODUCTION);
      return sendSuccess(res, { data: value });
    },
  };
}

export const dashboardController = createDashboardController();
