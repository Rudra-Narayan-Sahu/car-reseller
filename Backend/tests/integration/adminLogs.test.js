import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createAuthenticateAdmin } from '../../src/middlewares/authenticateAdmin.js';
import { createAdminLogsRouter } from '../../src/modules/audit/audit.admin.routes.js';
import { AUDIT_ACTIONS, createAuditService } from '../../src/modules/audit/audit.service.js';
import { clearRuntimeLogs, getRuntimeLogs, recordRuntimeLog } from '../../src/modules/audit/runtimeLogBuffer.js';
import { signAccessToken } from '../../src/modules/auth/auth.service.js';

function createLogsTestHarness() {
  const auditRows = [
    {
      id: 1,
      admin_id: 1,
      action: AUDIT_ACTIONS.AUTH_LOGIN_SUCCESS,
      entity_type: 'admin',
      entity_id: 1,
      changes_json: null,
      ip_address: '127.0.0.1',
      request_id: 'req_info_login_1',
      created_at: '2026-12-20T09:00:00.000Z',
      admin_email: 'admin@mahaveermotors.in',
      admin_name: 'Mahaveer Motors',
    },
    {
      id: 2,
      admin_id: 1,
      action: AUDIT_ACTIONS.CAR_CREATED,
      entity_type: 'car',
      entity_id: 12,
      changes_json: JSON.stringify({ name: '2023 Hyundai Creta SX' }),
      ip_address: '127.0.0.1',
      request_id: 'req_car_create_2',
      created_at: '2026-12-20T09:05:00.000Z',
      admin_email: 'admin@mahaveermotors.in',
      admin_name: 'Mahaveer Motors',
    },
    {
      id: 3,
      admin_id: 1,
      action: AUDIT_ACTIONS.AUTH_LOGIN_FAILED,
      entity_type: 'admin',
      entity_id: 1,
      changes_json: JSON.stringify({ failed_attempts: 4, password: 'ShouldBeRedacted', locked: false }),
      ip_address: '203.0.113.9',
      request_id: 'req_warn_fail_3',
      created_at: '2026-12-20T09:10:00.000Z',
      admin_email: 'admin@mahaveermotors.in',
      admin_name: 'Mahaveer Motors',
    },
    {
      id: 4,
      admin_id: 1,
      action: AUDIT_ACTIONS.CAR_ARCHIVED,
      entity_type: 'car',
      entity_id: 9,
      changes_json: JSON.stringify({ name: '2018 Maruti Swift' }),
      ip_address: '127.0.0.1',
      request_id: 'req_warn_archive_4',
      created_at: '2026-12-20T09:15:00.000Z',
      admin_email: 'admin@mahaveermotors.in',
      admin_name: 'Mahaveer Motors',
    },
  ];

  const filterRows = ({ warningActions = [], level = 'all', search = '' }) =>
    auditRows
      .filter((row) => {
        if ((level === 'warn' || level === 'warnings') && !warningActions.includes(row.action)) {
          return false;
        }
        if (level === 'info' && warningActions.includes(row.action)) {
          return false;
        }
        if (search) {
          const needle = search.toLowerCase();
          const haystack = [row.action, row.entity_type, row.request_id, row.ip_address, row.admin_email]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(needle)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at) || b.id - a.id);

  const auditRepo = {
    async countAuditLogSummary(_db, warningActions) {
      return {
        totalAudit: auditRows.length,
        warningAudit: auditRows.filter((r) => warningActions.includes(r.action)).length,
      };
    },
    async findAuditLogs(_db, { warningActions, level, search, limit, offset }) {
      const filtered = filterRows({ warningActions, level, search });
      return {
        rows: filtered.slice(offset, offset + limit),
        total: filtered.length,
      };
    },
  };

  const auditSvc = createAuditService({
    db: {},
    auditRepo,
    readRuntimeLogs: getRuntimeLogs,
  });

  const authMiddleware = createAuthenticateAdmin({
    findAdminById: async (id) => ({
      id,
      email: id === 2 ? 'viewer@mahaveermotors.in' : 'admin@mahaveermotors.in',
      full_name: id === 2 ? 'Viewer' : 'Mahaveer Motors',
      role: id === 2 ? 'VIEWER' : 'SUPER_ADMIN',
      is_active: true,
    }),
  });

  const app = createApp({
    adminLogsRouter: createAdminLogsRouter({ auditSvc, authMiddleware }),
  });

  return { app };
}

describe('Admin Logs HTTP Integration (Security, Audit & Warning Streams)', () => {
  beforeEach(() => {
    clearRuntimeLogs();
  });

  it('enforces auth (401), SUPER_ADMIN RBAC (403), and Zod query validation (400)', async () => {
    const { app } = createLogsTestHarness();

    const unauth = await request(app).get('/api/v1/admin/logs');
    expect(unauth.status).toBe(401);

    const viewerToken = await signAccessToken({
      adminId: 2,
      role: 'VIEWER',
      email: 'viewer@mahaveermotors.in',
    });
    const forbidden = await request(app)
      .get('/api/v1/admin/logs')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(forbidden.status).toBe(403);

    const adminToken = await signAccessToken({
      adminId: 1,
      role: 'SUPER_ADMIN',
      email: 'admin@mahaveermotors.in',
    });
    const invalidLevel = await request(app)
      .get('/api/v1/admin/logs?level=unknown')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(invalidLevel.status).toBe(400);
  });

  it('lists all logs and filters Warning Logs cleanly across DB audits and runtime alerts while redacting secrets', async () => {
    const { app } = createLogsTestHarness();
    const adminToken = await signAccessToken({
      adminId: 1,
      role: 'SUPER_ADMIN',
      email: 'admin@mahaveermotors.in',
    });

    // Inject runtime warning & error (with sensitive field to prove redaction & stack stripping)
    recordRuntimeLog({
      level: 'WARN',
      action: 'RATE_LIMIT_EXCEEDED',
      entityType: 'http',
      message: 'POST /api/v1/inquiries/whatsapp -> 429 Too many requests',
      metadata: {
        statusCode: 429,
        authorization: 'Bearer secret_token_should_redact',
        reason: 'Connect rediss://default:TopSecretRedisPass@host.example:6379 failed with Bearer abc987leak',
        stack: 'Error: leak',
      },
      requestId: 'req_ratelimit_5',
      ipAddress: '198.51.100.4',
    });

    // 1. All Logs includes INFO + WARN audits + live runtime warning
    const allRes = await request(app)
      .get('/api/v1/admin/logs?level=all')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allRes.status).toBe(200);
    expect(allRes.body.data).toHaveLength(5);
    expect(allRes.body.meta.summary).toEqual({
      totalAudit: 4,
      warningLogs: 3, // 2 warning audits + 1 live runtime warning
      runtimeAlerts: 1,
    });

    // 2. Warning Logs returns ONLY WARN/ERROR events (excludes INFO login/create)
    const warnRes = await request(app)
      .get('/api/v1/admin/logs?level=warnings')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(warnRes.status).toBe(200);
    expect(warnRes.body.data).toHaveLength(3);
    expect(warnRes.body.data.every((entry) => entry.level === 'WARN' || entry.level === 'ERROR')).toBe(true);

    // Verify sensitive secrets/stacks were stripped or redacted
    const serialized = JSON.stringify(warnRes.body.data);
    expect(serialized).not.toContain('ShouldBeRedacted');
    expect(serialized).not.toContain('secret_token_should_redact');
    expect(serialized).not.toContain('TopSecretRedisPass');
    expect(serialized).not.toContain('abc987leak');
    expect(serialized).not.toContain('Error: leak');
    expect(serialized).toContain('[REDACTED]');

    // 3. System source only returns live runtime warnings (excluding audit DB events)
    const sysRes = await request(app)
      .get('/api/v1/admin/logs?source=system')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(sysRes.status).toBe(200);
    expect(sysRes.body.data).toHaveLength(1);
    expect(sysRes.body.data[0].action).toBe('RATE_LIMIT_EXCEEDED');

    // 4. Search filters across action / requestId cleanly
    const searchRes = await request(app)
      .get('/api/v1/admin/logs?search=CAR_ARCHIVED')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].action).toBe('CAR_ARCHIVED');
  });
});
