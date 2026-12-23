import { sendSuccess } from '../../utils/response.js';
import { showroomQueriesService as defaultShowroomQueriesService } from './showroomQueries.service.js';

export function createShowroomQueriesController(service = defaultShowroomQueriesService) {
  return {
    async submitPublicQuery(req, res) {
      const { customer_name, customer_phone, service_interest, car_id, message } = req.validated.body;
      const result = await service.submitQuery({
        carId: car_id ?? null,
        customerName: customer_name,
        customerPhone: customer_phone,
        serviceInterest: service_interest,
        message: message ?? null,
      });

      return sendSuccess(res, { statusCode: 201, data: result });
    },

    async listAdminQueries(req, res) {
      const { items, summary, meta } = await service.listAdminQueries(req.validated.query);
      return sendSuccess(res, { data: items, meta: { ...meta, summary } });
    },

    async updateAdminQueryStatus(req, res) {
      const { queryId } = req.validated.params;
      const { status } = req.validated.body;
      const updated = await service.updateQueryStatus({
        queryId,
        status,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: updated });
    },
  };
}

export const showroomQueriesController = createShowroomQueriesController();
