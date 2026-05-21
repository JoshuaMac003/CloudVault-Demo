/**
 * Standardized API response helpers.
 *
 * Shape (success):
 *   { success, data?, message?, meta?, requestId }
 *
 * Backward compatibility: existing `data` payloads are unchanged.
 * `meta` is additive (pagination, timestamps, etc.).
 */

const buildPayload = (res, { success, data, message, meta, errors }) => {
  const payload = {
    success,
    requestId: res.locals?.requestId ?? null,
  };

  if (message) payload.message = message;
  if (data !== undefined && data !== null) payload.data = data;
  if (meta && Object.keys(meta).length > 0) payload.meta = meta;
  if (errors?.length) payload.errors = errors;

  return payload;
};

/**
 * @param {import('express').Response} res
 * @param {unknown} [data]
 * @param {{ statusCode?: number, message?: string, meta?: Record<string, unknown> }} [options]
 */
export const sendSuccess = (res, data, options = {}) => {
  const { statusCode = 200, message, meta } = options;
  return res.status(statusCode).json(
    buildPayload(res, { success: true, data, message, meta })
  );
};

/**
 * @param {import('express').Response} res
 * @param {unknown} data
 * @param {{ message?: string, meta?: Record<string, unknown> }} [options]
 */
export const sendCreated = (res, data, options = {}) =>
  sendSuccess(res, data, { ...options, statusCode: 201 });

/**
 * Paginated list response — keeps pagination inside `data` for legacy clients
 * and duplicates key fields in `meta` for the new contract.
 *
 * @param {import('express').Response} res
 * @param {Record<string, unknown>} data - e.g. { files, total, page, pages }
 * @param {{ page: number, limit: number, total: number, pages?: number }} pagination
 */
export const sendPaginated = (res, data, pagination) => {
  const { page, limit, total } = pagination;
  const pages = pagination.pages ?? (limit > 0 ? Math.ceil(total / limit) : 0);

  const dataWithPagination = {
    ...data,
    page,
    ...(data.total === undefined && { total }),
    ...(data.pages === undefined && { pages }),
  };

  return sendSuccess(res, dataWithPagination, {
    meta: { page, limit, total, pages },
  });
};

/**
 * Message-only success (no data body).
 * @param {import('express').Response} res
 * @param {string} message
 * @param {number} [statusCode]
 */
export const sendMessage = (res, message, statusCode = 200) =>
  sendSuccess(res, null, { message, statusCode });

/**
 * Re-wrap a legacy cached payload that may already include { success, data }.
 * @param {import('express').Response} res
 * @param {object} cached
 */
export const sendCached = (res, cached) => {
  // New cache shape: { data, meta }
  if (cached?.data !== undefined && !cached?.success) {
    const { page, limit, total, pages } = cached.meta || {};
    if (page !== undefined && total !== undefined) {
      return sendPaginated(res, cached.data, {
        page,
        limit: limit ?? 20,
        total,
        pages: pages ?? Math.ceil(total / (limit || 20)),
      });
    }
    return sendSuccess(res, cached.data, { meta: cached.meta });
  }
  // Legacy cache shape: { success, data, meta? }
  if (cached?.success && cached?.data !== undefined) {
    return sendSuccess(res, cached.data, { meta: cached.meta });
  }
  return sendSuccess(res, cached);
};
