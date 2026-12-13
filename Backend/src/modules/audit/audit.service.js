import { auditRepository } from './audit.repository.js';

export const AUDIT_ACTIONS = Object.freeze({
  AUTH_LOGIN_SUCCESS: 'AUTH_LOGIN_SUCCESS',
  AUTH_LOGIN_FAILED: 'AUTH_LOGIN_FAILED',
  AUTH_LOGIN_LOCKED: 'AUTH_LOGIN_LOCKED',
  AUTH_REFRESH_REUSE_DETECTED: 'AUTH_REFRESH_REUSE_DETECTED',
  AUTH_LOGOUT: 'AUTH_LOGOUT',
  AUTH_PASSWORD_CHANGED: 'AUTH_PASSWORD_CHANGED',
  AUTH_CLI_PASSWORD_RESET: 'AUTH_CLI_PASSWORD_RESET',
  ADMIN_CREATED: 'ADMIN_CREATED',
  ADMIN_STATUS_UPDATED: 'ADMIN_STATUS_UPDATED',
  CAR_CREATED: 'CAR_CREATED',
  CAR_UPDATED: 'CAR_UPDATED',
  CAR_STATUS_CHANGED: 'CAR_STATUS_CHANGED',
  CAR_ARCHIVED: 'CAR_ARCHIVED',
  CAR_IMAGES_ADDED: 'CAR_IMAGES_ADDED',
  CAR_IMAGE_PRIMARY_SET: 'CAR_IMAGE_PRIMARY_SET',
  CAR_IMAGE_DELETED: 'CAR_IMAGE_DELETED',
});

export const auditService = {
  async record(executor, { adminId, action, entityType, entityId = null, changes = null, ipAddress = null, requestId = null }) {
    return auditRepository.recordAuditLog(executor, {
      adminId,
      action,
      entityType,
      entityId,
      changes,
      ipAddress,
      requestId,
    });
  },
};
