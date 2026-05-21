import crypto from 'crypto';

const REQUEST_ID_HEADER = 'x-request-id';

/**
 * Assigns a unique request ID for tracing across logs, errors, and API responses.
 * Honors incoming X-Request-Id from gateways/load balancers when present.
 */
export const requestIdMiddleware = (req, res, next) => {
  const incoming = req.headers[REQUEST_ID_HEADER];
  const requestId =
    typeof incoming === 'string' && incoming.trim().length > 0
      ? incoming.trim().slice(0, 128)
      : crypto.randomUUID();

  req.requestId = requestId;
  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
};
