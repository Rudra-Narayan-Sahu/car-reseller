import pino from 'pino';
import { recordRuntimeLog } from '../modules/audit/runtimeLogBuffer.js';
import { env } from './env.js';

export const logger = pino({
  level: env.IS_TEST ? 'silent' : env.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.current_password',
      '*.new_password',
      '*.password_hash',
      '*.refreshToken',
      '*.accessToken',
    ],
    censor: '[REDACTED]',
  },
  base: {
    service: 'autoza-backend',
    env: env.NODE_ENV,
  },
  hooks: {
    logMethod(inputArgs, method, level) {
      if (level >= 40 && Array.isArray(inputArgs) && inputArgs.length > 0) {
        const first = inputArgs[0];
        const second = inputArgs[1];
        const meta = first && typeof first === 'object' ? { ...first } : null;

        if (meta && meta._capturedRuntime) {
          delete first._capturedRuntime;
        } else {
          const message =
            typeof second === 'string'
              ? second
              : typeof first === 'string'
                ? first
                : meta?.err?.message || 'Runtime warning logged';

          const requestId = meta?.requestId || null;
          let cleanMeta = null;
          if (meta) {
            const { requestId: _r, req: _req, res: _res, err: errObj, ...rest } = meta;
            if (errObj && typeof errObj === 'object') {
              rest.error = errObj.message || String(errObj);
              if (errObj.code) rest.code = errObj.code;
            } else if (typeof errObj === 'string') {
              rest.error = errObj;
            }
            if (Object.keys(rest).length > 0) {
              cleanMeta = rest;
            }
          }

          recordRuntimeLog({
            level: level >= 50 ? 'ERROR' : 'WARN',
            action: cleanMeta?.code || (level >= 50 ? 'RUNTIME_ERROR' : 'RUNTIME_WARNING'),
            entityType: 'system',
            message,
            metadata: cleanMeta,
            requestId,
          });
        }
      }

      return method.apply(this, inputArgs);
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
