import { sendSuccess } from '../../utils/response.js';
import { inquiriesService as defaultInquiriesService } from './inquiries.service.js';

export function createInquiriesController(service = defaultInquiriesService) {
  return {
    async createWhatsappInquiry(req, res) {
      const { car_id, customer_name, customer_phone, note } = req.validated.body;
      const result = await service.createWhatsappInquiry({
        carId: car_id,
        customerName: customer_name ?? null,
        customerPhone: customer_phone ?? null,
        note: note ?? null,
      });

      return sendSuccess(res, { statusCode: 201, data: result });
    },

    async listAdminInquiries(req, res) {
      const { items, meta } = await service.listAdminInquiries(req.validated.query);
      return sendSuccess(res, { data: items, meta });
    },
  };
}

export const inquiriesController = createInquiriesController();
