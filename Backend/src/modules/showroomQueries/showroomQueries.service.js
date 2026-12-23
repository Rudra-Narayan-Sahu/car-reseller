import { bloomRegistry as defaultBloomRegistry } from '../../cache/bloomRegistry.js';
import { cacheManager as defaultCacheManager } from '../../cache/cacheManager.js';
import { db as defaultDb } from '../../config/database.js';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';
import { buildPaginationMeta, normalizePagination } from '../../utils/pagination.js';
import { AUDIT_ACTIONS, auditService as defaultAuditService } from '../audit/audit.service.js';
import { carsRepository as defaultCarsRepository } from '../cars/cars.repository.js';
import { maskPhone } from '../inquiries/inquiries.schema.js';
import { showroomQueriesRepository as defaultShowroomQueriesRepository } from './showroomQueries.repository.js';
import { toShowroomQueryDTO } from './showroomQueries.schema.js';

export function createShowroomQueriesService({
  db = defaultDb,
  carsRepo = defaultCarsRepository,
  queriesRepo = defaultShowroomQueriesRepository,
  auditSvc = defaultAuditService,
  cache = defaultCacheManager,
  bloom = defaultBloomRegistry,
} = {}) {
  return {
    async submitQuery({
      carId = null,
      customerName,
      customerPhone,
      serviceInterest,
      message = null,
    }) {
      let resolvedCarId = null;

      if (carId !== undefined && carId !== null) {
        if (!bloom.mightContainCar(carId)) {
          throw new NotFoundError('Selected vehicle was not found');
        }
        const car = await carsRepo.findPublicCarByIdOrSlug(db, carId);
        if (!car) {
          throw new NotFoundError('Selected vehicle was not found');
        }
        if (car.availability_status === 'SOLD') {
          throw new ConflictError('Selected vehicle has already been sold');
        }
        resolvedCarId = car.id;
      }

      const created = await queriesRepo.createQuery(db, {
        carId: resolvedCarId,
        customerName,
        customerPhoneMasked: maskPhone(customerPhone),
        serviceInterest,
        message: message ?? null,
        status: 'NEW',
      });

      await cache.invalidateAdminDashboard();

      return toShowroomQueryDTO(created);
    },

    async listAdminQueries({ page = 1, limit = 20, status = 'all', search = '' } = {}) {
      const pagination = normalizePagination({ page, limit, maxLimit: 50 });
      const { rows, total, summary } = await queriesRepo.findQueries(db, {
        status,
        search: search ? search.trim() : '',
        offset: pagination.offset,
        limit: pagination.limit,
      });

      return {
        items: rows.map(toShowroomQueryDTO),
        summary,
        meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
      };
    },

    async updateQueryStatus({
      queryId,
      status,
      adminId,
      ipAddress = null,
      requestId = null,
    }) {
      const existing = await queriesRepo.findById(db, queryId);
      if (!existing) {
        throw new NotFoundError('Showroom query not found');
      }

      let updated;
      if (typeof db?.transaction === 'function') {
        updated = await db.transaction(async (trx) => {
          const row = await queriesRepo.updateStatus(trx, queryId, status);
          await auditSvc.record(trx, {
            adminId,
            action: AUDIT_ACTIONS.SHOWROOM_QUERY_STATUS_UPDATED,
            entityType: 'SHOWROOM_QUERY',
            entityId: queryId,
            changes: { previousStatus: existing.status, status },
            ipAddress,
            requestId,
          });
          return row;
        });
      } else {
        updated = await queriesRepo.updateStatus(db, queryId, status);
        await auditSvc.record(db, {
          adminId,
          action: AUDIT_ACTIONS.SHOWROOM_QUERY_STATUS_UPDATED,
          entityType: 'SHOWROOM_QUERY',
          entityId: queryId,
          changes: { previousStatus: existing.status, status },
          ipAddress,
          requestId,
        });
      }

      await cache.invalidateAdminDashboard();

      return toShowroomQueryDTO(updated);
    },
  };
}

export const showroomQueriesService = createShowroomQueriesService();
