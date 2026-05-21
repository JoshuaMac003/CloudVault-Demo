/**
 * Centralized cache configuration.
 * Bump CACHE_VERSION to invalidate all cached entries globally.
 */
export const CACHE_VERSION = 'v2';

export const CACHE_PREFIX = `cv:${CACHE_VERSION}`;

export const CACHE_NAMESPACES = {
  FILES: 'files',
  NOTIFICATIONS: 'notifications',
  DASHBOARD: 'dashboard',
};

export const CACHE_TTL = {
  FILE_LIST: 60,
  NOTIFICATIONS: 120,
  DASHBOARD: 300,
};

/** SCAN batch size — non-blocking iteration */
export const SCAN_COUNT = 100;
