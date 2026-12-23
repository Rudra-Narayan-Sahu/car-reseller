import { sendSuccess } from '../../utils/response.js';
import { adminCarsService as defaultAdminCarsService } from './cars.admin.service.js';

export function createAdminCarsController(service = defaultAdminCarsService) {
  return {
    async create(req, res) {
      const car = await service.createCar({
        payload: req.validated.body,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { statusCode: 201, data: car });
    },

    async list(req, res) {
      const { items, meta } = await service.listAdminCars(req.validated.query);
      return sendSuccess(res, { data: items, meta });
    },

    async getById(req, res) {
      const car = await service.getAdminCarById(req.validated.params.carId);
      return sendSuccess(res, { data: car });
    },

    async update(req, res) {
      const car = await service.updateCar({
        carId: req.validated.params.carId,
        payload: req.validated.body,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: car });
    },

    async updateStatus(req, res) {
      const car = await service.updateCarStatus({
        carId: req.validated.params.carId,
        payload: req.validated.body,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: car });
    },

    async remove(req, res) {
      const result = await service.archiveCar({
        carId: req.validated.params.carId,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: result });
    },

    async updateDiscount(req, res) {
      const car = await service.applyCarDiscount({
        carId: req.validated.params.carId,
        payload: req.validated.body,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: car });
    },

    async removeDiscount(req, res) {
      const car = await service.clearCarDiscount({
        carId: req.validated.params.carId,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: car });
    },
  };
}

export const adminCarsController = createAdminCarsController();
