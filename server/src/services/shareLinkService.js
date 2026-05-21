import SharedLink from '../models/SharedLink.js';
import { ApiError } from '../utils/ApiError.js';

export const LINK_STATUS = {
  ACTIVE: 'active',
  EXPIRED: 'expired',
  REVOKED: 'revoked',
  LIMIT_REACHED: 'limit_reached',
  NOT_FOUND: 'not_found',
};

/**
 * Evaluate share link state without side effects.
 * Expiry is checked in application code — never via MongoDB TTL.
 */
export const evaluateLinkStatus = (link) => {
  if (!link) {
    return { status: LINK_STATUS.NOT_FOUND, link: null };
  }

  if (!link.isActive) {
    return { status: LINK_STATUS.REVOKED, link };
  }

  if (link.expiresAt && new Date(link.expiresAt).getTime() <= Date.now()) {
    return { status: LINK_STATUS.EXPIRED, link };
  }

  if (
    link.maxDownloads != null &&
    link.downloadCount >= link.maxDownloads
  ) {
    return { status: LINK_STATUS.LIMIT_REACHED, link };
  }

  return { status: LINK_STATUS.ACTIVE, link };
};

/**
 * Map link status to HTTP error for access endpoints.
 */
export const errorForStatus = (status) => {
  switch (status) {
    case LINK_STATUS.EXPIRED:
      return ApiError.gone('This share link has expired');
    case LINK_STATUS.LIMIT_REACHED:
      return ApiError.forbidden('Download limit reached for this link');
    case LINK_STATUS.REVOKED:
      return ApiError.notFound('Share link not found or has been revoked');
    case LINK_STATUS.NOT_FOUND:
    default:
      return ApiError.notFound('Share link not found');
  }
};

/**
 * Assert link allows file access; throws ApiError otherwise.
 */
export const assertLinkAccessible = (link) => {
  const { status } = evaluateLinkStatus(link);
  if (status !== LINK_STATUS.ACTIVE) {
    throw errorForStatus(status);
  }
};

/**
 * Load share link by token.
 */
export const findByToken = async (token, options = {}) => {
  const { includePassword = false, populateFile = true } = options;

  let query = SharedLink.findOne({ token });

  if (includePassword) {
    query = query.select('+password');
  }

  if (populateFile) {
    query = query.populate('file', 'name mimeType size thumbnailUrl url isDeleted');
  }

  return query;
};

/**
 * Public metadata for share info page (no file URL).
 */
export const toShareInfoDto = (link, status) => ({
  fileName: link?.file?.name ?? null,
  mimeType: link?.file?.mimeType ?? null,
  requiresPassword: !!link?.password,
  status,
  expired: status === LINK_STATUS.EXPIRED,
  revoked: status === LINK_STATUS.REVOKED,
  limitReached: status === LINK_STATUS.LIMIT_REACHED,
  expiresAt: link?.expiresAt ?? null,
  canAccess: status === LINK_STATUS.ACTIVE,
});

/**
 * File payload for successful access (never call when not ACTIVE).
 */
export const toFileAccessDto = (file) => ({
  name: file.name,
  mimeType: file.mimeType,
  size: file.size,
  url: file.url,
  thumbnailUrl: file.thumbnailUrl,
});

/**
 * Record a successful download against the link.
 */
export const recordAccess = async (link) => {
  link.downloadCount += 1;
  link.lastAccessedAt = new Date();
  await link.save();
};
