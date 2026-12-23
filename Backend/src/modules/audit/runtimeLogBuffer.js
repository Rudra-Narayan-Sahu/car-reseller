const MAX_RUNTIME_LOGS = 200;

const SENSITIVE_KEY_PATTERN =
  /^(password|new_password|current_password|password_hash|refresh_token|access_token|raw_token|secret|jwt_secret|cookie|authorization|api_key|apikey|cloudinary_api_secret|db_password|redis_url)$/i;
const SENSITIVE_SUBSTR_PATTERN = /(secret|password_hash|access_token|refresh_token|authorization)/i;

const buffer = [];
let nextSeq = 1;

export function sanitizeLogValue(value, depth = 0) {
  if (value === null || value === undefined) return value;
  if (depth > 4) return '[Truncated]';

  if (typeof value === 'string') {
    const redacted = value
      .replace(/([a-z][a-z0-9+.-]*:\/\/[^:\s/]+:)[^@\s/]+@/gi, '$1[REDACTED]@')
      .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]');
    return redacted.length > 500 ? `${redacted.slice(0, 497)}...` : redacted;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeLogValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (key === 'stack' || key.startsWith('_')) continue;
      if (SENSITIVE_KEY_PATTERN.test(key) || SENSITIVE_SUBSTR_PATTERN.test(key)) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = sanitizeLogValue(val, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

export function recordRuntimeLog({
  level = 'WARN',
  action = 'SYSTEM_WARNING',
  entityType = 'system',
  message = '',
  metadata = null,
  requestId = null,
  ipAddress = null,
} = {}) {
  const normalizedLevel = level === 'ERROR' || level === 'FATAL' ? 'ERROR' : 'WARN';
  const entry = {
    id: `sys_${nextSeq++}`,
    source: 'SYSTEM',
    level: normalizedLevel,
    action: String(action || 'SYSTEM_WARNING').slice(0, 64),
    entityType: String(entityType || 'system').slice(0, 48),
    entityId: null,
    message: sanitizeLogValue(String(message || 'System warning recorded')),
    details: metadata ? sanitizeLogValue(metadata) : null,
    adminEmail: null,
    adminName: null,
    ipAddress: ipAddress ? String(ipAddress).slice(0, 45) : null,
    requestId: requestId ? String(requestId).slice(0, 64) : null,
    createdAt: new Date().toISOString(),
  };

  buffer.unshift(entry);
  if (buffer.length > MAX_RUNTIME_LOGS) {
    buffer.length = MAX_RUNTIME_LOGS;
  }
  return entry;
}

export function getRuntimeLogs() {
  return [...buffer];
}

export function clearRuntimeLogs() {
  buffer.length = 0;
}
