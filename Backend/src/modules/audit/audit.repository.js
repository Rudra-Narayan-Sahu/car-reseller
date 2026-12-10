import { db } from '../../config/database.js';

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
      .innerJoin('admins as a', 'al.admin_id', 'a.id')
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
};
