import crypto from 'crypto';
import { getRedis } from '../config/redis.js';
import {
  CACHE_PREFIX,
  CACHE_NAMESPACES,
  CACHE_TTL,
  SCAN_COUNT,
} from '../constants/cache.js';
import logger from '../utils/logger.js';

export { CACHE_TTL };

const generationKey = (namespace, userId) =>
  `${CACHE_PREFIX}:${namespace}:${userId}:__gen`;

/**
 * Stable hash for query objects (file list filters, pagination, etc.)
 */
export const hashCacheKey = (input) =>
  crypto.createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 16);

/**
 * Build a versioned Redis key.
 * @param {string} namespace
 * @param {...string} parts
 */
export const buildKey = (namespace, ...parts) =>
  [CACHE_PREFIX, namespace, ...parts.filter(Boolean)].join(':');

/**
 * @param {string} key
 */
export const get = async (key) => {
  try {
    const raw = await getRedis().get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.debug('Cache get failed', { key, error: err.message });
    return null;
  }
};

/**
 * @param {string} key
 * @param {unknown} value
 * @param {number} [ttlSeconds]
 */
export const set = async (key, value, ttlSeconds = CACHE_TTL.FILE_LIST) => {
  try {
    await getRedis().setex(key, ttlSeconds, JSON.stringify(value));
  } catch (err) {
    logger.debug('Cache set failed', { key, error: err.message });
  }
};

/**
 * Delete a single exact key (never use KEYS).
 * @param {string} key
 */
export const del = async (key) => {
  try {
    await getRedis().del(key);
  } catch (err) {
    logger.debug('Cache del failed', { key, error: err.message });
  }
};

/**
 * Non-blocking pattern delete using SCAN + pipelined DEL.
 * Use sparingly — prefer generation-based invalidation for hot paths.
 *
 * @param {string} pattern - e.g. cv:v2:files:userId:*
 * @returns {Promise<number>} deleted key count
 */
export const scanDelete = async (pattern) => {
  try {
    const redis = getRedis();
    let cursor = '0';
    let deleted = 0;

    do {
      const [nextCursor, keys] = await redis.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        SCAN_COUNT
      );

      cursor = nextCursor;

      if (keys.length > 0) {
        const pipeline = redis.pipeline();
        keys.forEach((k) => pipeline.del(k));
        await pipeline.exec();
        deleted += keys.length;
      }
    } while (cursor !== '0');

    if (deleted > 0) {
      logger.debug('Cache scanDelete', { pattern, deleted });
    }

    return deleted;
  } catch (err) {
    logger.debug('Cache scanDelete failed', { pattern, error: err.message });
    return 0;
  }
};

/**
 * Read per-user cache generation (defaults to 0).
 */
export const getGeneration = async (namespace, userId) => {
  try {
    const value = await getRedis().get(generationKey(namespace, userId));
    return value ?? '0';
  } catch {
    return '0';
  }
};

/**
 * O(1) cache bust — increments generation so prior keys are ignored.
 * Old keys expire via TTL without blocking Redis.
 */
export const bumpGeneration = async (namespace, userId) => {
  try {
    const key = generationKey(namespace, userId);
    const gen = await getRedis().incr(key);
    await getRedis().expire(key, 86400);
    return gen;
  } catch (err) {
    logger.debug('Cache bumpGeneration failed', { namespace, userId, error: err.message });
    return null;
  }
};

/**
 * File list cache key including user generation + query hash.
 */
export const getFileListCacheKey = async (userId, query) => {
  const gen = await getGeneration(CACHE_NAMESPACES.FILES, userId);
  const queryHash = hashCacheKey(query);
  return buildKey(CACHE_NAMESPACES.FILES, String(userId), gen, queryHash);
};

/**
 * Invalidate all file list caches for a user (O(1)).
 */
export const invalidateUserFiles = async (userId) => {
  await bumpGeneration(CACHE_NAMESPACES.FILES, userId);
};

/**
 * Invalidate notification caches for a user.
 */
export const invalidateUserNotifications = async (userId) => {
  await bumpGeneration(CACHE_NAMESPACES.NOTIFICATIONS, userId);
  await scanDelete(`${CACHE_PREFIX}:${CACHE_NAMESPACES.NOTIFICATIONS}:${userId}:*`);
};

/**
 * Notification list cache key.
 */
export const getNotificationListCacheKey = async (userId, query) => {
  const gen = await getGeneration(CACHE_NAMESPACES.NOTIFICATIONS, userId);
  const queryHash = hashCacheKey(query);
  return buildKey(CACHE_NAMESPACES.NOTIFICATIONS, String(userId), gen, queryHash);
};

/**
 * @deprecated Use invalidateUserFiles or scanDelete — kept for legacy imports.
 * Maps old patterns: files:userId:* → generation bump; otherwise SCAN.
 */
export const delByPattern = async (pattern) => {
  const filesMatch = pattern.match(/^files:([^:*]+):\*$/);
  if (filesMatch) {
    return invalidateUserFiles(filesMatch[1]);
  }

  const notificationsMatch = pattern.match(/^notifications:([^:*]+):\*$/);
  if (notificationsMatch) {
    return invalidateUserNotifications(notificationsMatch[1]);
  }

  const normalized = pattern.includes(CACHE_PREFIX)
    ? pattern
    : `${CACHE_PREFIX}:${pattern.replace(/^cv:/, '')}`;

  return scanDelete(normalized);
};
