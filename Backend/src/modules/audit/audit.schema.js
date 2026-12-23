import { z } from 'zod';
import { sanitizeLogValue } from './runtimeLogBuffer.js';

export const WARNING_AUDIT_ACTIONS = Object.freeze([
  'AUTH_LOGIN_FAILED',
  'AUTH_LOGIN_LOCKED',
  'AUTH_REFRESH_REUSE_DETECTED',
  'ADMIN_STATUS_UPDATED',
  'CAR_ARCHIVED',
  'CAR_IMAGE_DELETED',
]);

export const adminLogsQuerySchema = z.object({
  level: z.enum(['all', 'warnings', 'warn', 'error', 'info']).optional().default('all'),
  source: z.enum(['all', 'audit', 'system']).optional().default('all'),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});

function parseChangesJson(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return sanitizeLogValue(raw);
  try {
    return sanitizeLogValue(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function classifyAuditLevel(action, changes = null) {
  if (action === 'ADMIN_STATUS_UPDATED') {
    return changes?.is_active === false ? 'WARN' : 'INFO';
  }
  return WARNING_AUDIT_ACTIONS.includes(action) ? 'WARN' : 'INFO';
}

function describeAuditAction(row, changes) {
  const target = row.entity_id ? `${row.entity_type} #${row.entity_id}` : row.entity_type;
  switch (row.action) {
    case 'AUTH_LOGIN_SUCCESS':
      return `Super Admin signed in successfully`;
    case 'AUTH_LOGIN_FAILED':
      return `Failed admin sign-in attempt (${changes?.failed_attempts ?? 1} consecutive failure(s))`;
    case 'AUTH_LOGIN_LOCKED':
      return `Admin account locked for 15 minutes due to repeated failed sign-in attempts`;
    case 'AUTH_REFRESH_REUSE_DETECTED':
      return `Refresh token reuse detected — revoked entire session token family`;
    case 'AUTH_LOGOUT':
      return changes?.revoke_all ? 'Signed out and revoked all active sessions' : 'Admin signed out';
    case 'AUTH_PASSWORD_CHANGED':
      return 'Admin password changed and all previous sessions revoked';
    case 'ADMIN_CREATED':
      return `Added Super Admin account (${changes?.email || target})`;
    case 'ADMIN_STATUS_UPDATED':
      return changes?.is_active === false
        ? `Deactivated Super Admin account #${row.entity_id}`
        : `Activated Super Admin account #${row.entity_id}`;
    case 'CAR_CREATED':
      return `Created vehicle listing (${changes?.name || target})`;
    case 'CAR_UPDATED':
      return `Updated vehicle details (${changes?.name || target})`;
    case 'CAR_STATUS_CHANGED':
      return `Updated publication/availability status on ${target}`;
    case 'CAR_DISCOUNT_UPDATED':
      return Number(changes?.discount_amount || 0) > 0
        ? `Applied ₹${changes.discount_amount} (${changes.discount_percent}% OFF) discount on ${changes?.name || target}`
        : `Cleared discount on ${changes?.name || target}`;
    case 'CAR_ARCHIVED':
      return `Archived vehicle listing (${changes?.name || target})`;
    case 'CAR_IMAGES_ADDED':
      return `Uploaded ${changes?.count ?? 'vehicle'} image(s) to ${target}`;
    case 'CAR_IMAGE_PRIMARY_SET':
      return `Set primary gallery photo on ${target}`;
    case 'CAR_IMAGE_DELETED':
      return `Deleted image #${row.entity_id} from vehicle #${changes?.car_id ?? '?'}`;
    case 'SHOWROOM_QUERY_STATUS_UPDATED':
      return `Updated showroom query #${row.entity_id} status to ${changes?.status ?? '?'}`;
    default:
      return `${row.action} on ${target}`;
  }
}

export function toAuditLogEntryDTO(row) {
  const details = parseChangesJson(row.changes_json);
  return {
    id: `audit_${row.id}`,
    source: 'AUDIT',
    level: classifyAuditLevel(row.action, details),
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id ?? null,
    message: describeAuditAction(row, details),
    details,
    adminEmail: row.admin_email ?? null,
    adminName: row.admin_name ?? null,
    ipAddress: row.ip_address ?? null,
    requestId: row.request_id ?? null,
    createdAt: row.created_at,
  };
}
