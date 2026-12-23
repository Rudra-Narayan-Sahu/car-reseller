import { bloomRegistry as defaultBloomRegistry } from '../../cache/bloomRegistry.js';
import { cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';
import { whatsappAdapter as defaultWhatsappAdapter } from '../../integrations/whatsapp/whatsappAdapter.js';
import { buildPaginationMeta, normalizePagination } from '../../utils/pagination.js';
import { carsRepository as defaultCarsRepository } from '../cars/cars.repository.js';
import { inquiriesRepository as defaultInquiriesRepository } from './inquiries.repository.js';
import { maskPhone, toInquiryDTO } from './inquiries.schema.js';

export function createInquiriesService({
  db = defaultDb,
  carsRepo = defaultCarsRepository,
  inquiriesRepo = defaultInquiriesRepository,
  whatsapp = defaultWhatsappAdapter,
  cache = defaultCacheManager,
  bloom = defaultBloomRegistry,
} = {}) {
  return {
    async createWhatsappInquiry({ carId, customerName = null, customerPhone = null, note = null }) {
      if (!bloom.mightContainCar(carId)) {
        throw new NotFoundError('Car not found');
      }

      const car = await carsRepo.findPublicCarByIdOrSlug(db, carId);
      if (!car) {
        throw new NotFoundError('Car not found');
      }
      if (car.availability_status === 'SOLD') {
        throw new ConflictError('This vehicle has already been sold');
      }

      const { whatsappUrl, messagePreview } = whatsapp.buildClickToChatUrl({
        car,
        customerName,
        note,
      });

      const created = await inquiriesRepo.createInquiry(db, {
        carId: car.id,
        channel: 'WHATSAPP_CLICK',
        customerName,
        customerPhoneMasked: maskPhone(customerPhone),
        messagePreview,
        status: 'INITIATED',
      });

      await cache.invalidateAdminDashboard();

      return {
        inquiryId: created.id,
        carId: car.id,
        carName: car.name,
        whatsappUrl,
      };
    },

    async listAdminInquiries({ page = 1, limit = 20, car_id }) {
      const pagination = normalizePagination({ page, limit, maxLimit: 50 });
      const { rows, total } = await inquiriesRepo.findInquiries(db, {
        carId: car_id,
        offset: pagination.offset,
        limit: pagination.limit,
      });

      return {
        items: rows.map(toInquiryDTO),
        meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
      };
    },
  };
}

export const inquiriesService = createInquiriesService();
