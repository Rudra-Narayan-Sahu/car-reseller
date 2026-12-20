import { sendSuccess } from '../../utils/response.js';
import { auditService as defaultAuditService } from './audit.service.js';

export function createAuditController(service = defaultAuditService) {
  return {
    async listLogs(req, res) {
      const result = await service.listLogs(req.validated.query);
      return sendSuccess(res, {
        data: result.items,
        meta: {
          ...result.meta,
          summary: result.summary,
        },
      });
    },
  };
}
