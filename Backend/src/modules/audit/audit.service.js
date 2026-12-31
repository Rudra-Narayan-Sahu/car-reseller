import { db as defaultDb } from '../../config/database.js';
import { buildPaginationMeta, normalizePagination } from '../../utils/pagination.js';
import { auditRepository } from './audit.repository.js';
import { toAuditLogEntryDTO, WARNING_AUDIT_ACTIONS } from './audit.schema.js';
import { getRuntimeLogs } from './runtimeLogBuffer.js';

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
  CAR_DISCOUNT_UPDATED: 'CAR_DISCOUNT_UPDATED',
  CAR_ARCHIVED: 'CAR_ARCHIVED',
  CAR_IMAGES_ADDED: 'CAR_IMAGES_ADDED',
  CAR_IMAGE_PRIMARY_SET: 'CAR_IMAGE_PRIMARY_SET',
  CAR_IMAGE_DELETED: 'CAR_IMAGE_DELETED',
  SHOWROOM_QUERY_STATUS_UPDATED: 'SHOWROOM_QUERY_STATUS_UPDATED',
});

function matchesRuntimeFilters(entry, { level, search }) {
  if (level === 'info') return false;
  if (level === 'warn' && entry.level !== 'WARN') return false;
  if (level === 'error' && entry.level !== 'ERROR') return false;
  if (level === 'warnings' && entry.level !== 'WARN' && entry.level !== 'ERROR') return false;

  if (search) {
    const needle = search.toLowerCase();
    const haystack = [entry.action, entry.entityType, entry.message, entry.requestId, entry.ipAddress]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

export function createAuditService({
  db = defaultDb,
  auditRepo = auditRepository,
  readRuntimeLogs = getRuntimeLogs,
} = {}) {
  return {
    async record(executor, { adminId, action, entityType, entityId = null, changes = null, ipAddress = null, requestId = null }) {
      return auditRepo.recordAuditLog(executor, {
        adminId,
        action,
        entityType,
        entityId,
        changes,
        ipAddress,
        requestId,
      });
    },

    async listLogs(query = {}) {
      const pagination = normalizePagination({ page: query.page, limit: query.limit, maxLimit: 100 });
      const level = query.level || 'all';
      const source = query.source || 'all';
      const search = (query.search || '').trim();

      const allRuntime = readRuntimeLogs();
      const summaryPromise = auditRepo.countAuditLogSummary
        ? auditRepo.countAuditLogSummary(db, WARNING_AUDIT_ACTIONS)
        : Promise.resolve({ totalAudit: 0, warningAudit: 0 });

      const buildSummary = (summaryDb) => {
        const runtimeAlerts = allRuntime.length;
        return {
          totalAudit: summaryDb.totalAudit,
          warningLogs: summaryDb.warningAudit + runtimeAlerts,
          runtimeAlerts,
        };
      };

      const filteredRuntime =
        source === 'audit' ? [] : allRuntime.filter((entry) => matchesRuntimeFilters(entry, { level, search }));

      if (source === 'system' || level === 'error') {
        const summaryDb = await summaryPromise;
        const paged = filteredRuntime.slice(pagination.offset, pagination.offset + pagination.limit);
        return {
          items: paged,
          summary: buildSummary(summaryDb),
          meta: buildPaginationMeta({
            page: pagination.page,
            limit: pagination.limit,
            total: filteredRuntime.length,
          }),
        };
      }

      if (source === 'audit') {
        const [summaryDb, { rows, total }] = await Promise.all([
          summaryPromise,
          auditRepo.findAuditLogs(db, {
            warningActions: WARNING_AUDIT_ACTIONS,
            level,
            search,
            limit: pagination.limit,
            offset: pagination.offset,
          }),
        ]);
        return {
          items: rows.map(toAuditLogEntryDTO),
          summary: buildSummary(summaryDb),
          meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
        };
      }

      // Unified source === 'all': execute summary and paginated query concurrently
      const fetchCap = Math.min(Math.max(pagination.offset + pagination.limit, 50), 500);
      const [summaryDb, { rows, total: dbTotal }] = await Promise.all([
        summaryPromise,
        auditRepo.findAuditLogs(db, {
          warningActions: WARNING_AUDIT_ACTIONS,
          level,
          search,
          limit: fetchCap,
          offset: 0,
        }),
      ]);

      const merged = [...rows.map(toAuditLogEntryDTO), ...filteredRuntime].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      const items = merged.slice(pagination.offset, pagination.offset + pagination.limit);
      return {
        items,
        summary: buildSummary(summaryDb),
        meta: buildPaginationMeta({
          page: pagination.page,
          limit: pagination.limit,
          total: dbTotal + filteredRuntime.length,
        }),
      };
    },
  };
}

export const auditService = createAuditService();
