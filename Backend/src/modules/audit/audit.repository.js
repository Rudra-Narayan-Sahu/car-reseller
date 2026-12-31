import { db } from '../../config/database.js';
import { escapeLikePattern } from '../cars/cars.repository.js';

export const auditRepository = {
  async recordAuditLog(executor = db, { adminId, action, entityType, entityId = null, changes = null, ipAddress = null, requestId = null }) {
    const [insertedId] = await executor('audit_logs').insert({
      admin_id: adminId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      changes_json: changes ? JSON.stringify(changes) : null,
      ip_address: ipAddress,
      request_id: requestId,
    });
    return insertedId;
  },

  async findAuditLogsByEntity(executor = db, { entityType, entityId, limit = 50 }) {
    return executor('audit_logs as al')
      .leftJoin('admins as a', 'al.admin_id', 'a.id')
      .select(
        'al.id',
        'al.action',
        'al.entity_type',
        'al.entity_id',
        'al.changes_json',
        'al.ip_address',
        'al.request_id',
        'al.created_at',
        'a.email as admin_email',
        'a.full_name as admin_name'
      )
      .where('al.entity_type', entityType)
      .andWhere('al.entity_id', entityId)
      .orderBy('al.created_at', 'desc')
      .limit(limit);
  },

  async findAuditLogs(
    executor = db,
    { warningActions = [], level = 'all', search = '', limit = 25, offset = 0 } = {}
  ) {
    const applyFilter = (qb) => {
      if ((level === 'warn' || level === 'warnings') && warningActions.length > 0) {
        qb.whereIn('al.action', warningActions);
      } else if (level === 'info' && warningActions.length > 0) {
        qb.whereNotIn('al.action', warningActions);
      }

      if (search) {
        const escaped = escapeLikePattern(search);
        if (escaped) {
          const pattern = `%${escaped}%`;
          qb.andWhere(function searchAudit() {
            this.where('al.action', 'like', pattern)
              .orWhere('al.entity_type', 'like', pattern)
              .orWhere('al.request_id', 'like', pattern)
              .orWhere('al.ip_address', 'like', pattern)
              .orWhere('a.email', 'like', pattern)
              .orWhere('a.full_name', 'like', pattern);
          });
        }
      }
      return qb;
    };

    const countPromise = applyFilter(
      executor('audit_logs as al').leftJoin('admins as a', 'al.admin_id', 'a.id')
    )
      .count('al.id as total')
      .first();

    const rowsPromise = applyFilter(
      executor('audit_logs as al').leftJoin('admins as a', 'al.admin_id', 'a.id')
    )
      .select(
        'al.id',
        'al.action',
        'al.entity_type',
        'al.entity_id',
        'al.changes_json',
        'al.ip_address',
        'al.request_id',
        'al.created_at',
        'a.email as admin_email',
        'a.full_name as admin_name'
      )
      .orderBy('al.created_at', 'desc')
      .orderBy('al.id', 'desc')
      .limit(limit)
      .offset(offset);

    const [countRow, rows] = await Promise.all([countPromise, rowsPromise]);
    return { rows, total: Number(countRow?.total || 0) };
  },

  async countAuditLogSummary(executor = db, warningActions = []) {
    const rawHelper = typeof executor.raw === 'function' ? executor : db;
    const qb = executor('audit_logs').count('id as total');
    if (warningActions.length > 0) {
      const placeholders = warningActions.map(() => '?').join(', ');
      qb.select(
        rawHelper.raw(
          `COALESCE(SUM(CASE WHEN action IN (${placeholders}) THEN 1 ELSE 0 END), 0) as warning_total`,
          warningActions
        )
      );
    }
    const row = await qb.first();
    return {
      totalAudit: Number(row?.total || 0),
      warningAudit: Number(row?.warning_total || 0),
    };
  },
};
