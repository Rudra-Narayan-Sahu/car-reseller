import { sendSuccess } from '../../utils/response.js';
import { mediaService as defaultMediaService } from './media.service.js';

export function createMediaController(service = defaultMediaService) {
  return {
    async uploadCarImages(req, res) {
      const { carId } = req.validated.params;
      const setPrimaryIndex = req.validated.body?.set_primary_index;

      const uploaded = await service.uploadCarImages({
        carId,
        files: req.files,
        setPrimaryIndex,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { statusCode: 201, data: uploaded });
    },

    async setPrimary(req, res) {
      const { carId, imageId } = req.validated.params;
      const image = await service.setPrimaryImage({
        carId,
        imageId,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: image });
    },

    async remove(req, res) {
      const { imageId } = req.validated.params;
      const result = await service.deleteImage({
        imageId,
        adminId: req.admin.id,
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      return sendSuccess(res, { data: result });
    },
  };
}

export const mediaController = createMediaController();
