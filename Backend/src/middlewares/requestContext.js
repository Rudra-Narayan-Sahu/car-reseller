import crypto from 'node:crypto';
import pinoHttp from 'pino-http';
import { logger } from '../config/logger.js';

export const requestContext = [
  function attachCorrelationId(req, res, next) {
    const incomingId = req.get('x-request-id');
    const requestId =
      incomingId && /^[a-zA-Z0-9_-]{8,64}$/.test(incomingId)
        ? incomingId
        : `req_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  },
  pinoHttp({
    logger,
    genReqId: (req) => req.requestId,
    customProps: (req) => ({ requestId: req.requestId }),
    serializers: {
      req: (req) => ({
        id: req.id,
        method: req.method,
        url: req.url,
        remoteAddress: req.remoteAddress,
      }),
      res: (res) => ({
        statusCode: res.statusCode,
      }),
    },
    autoLogging: {
      ignore: (req) => req.url === '/health/live',
    },
  }),
];
