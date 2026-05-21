import Redis from 'ioredis';
import { env } from './env.js';
import logger from '../utils/logger.js';

let redisClient = null;
/** True only after a successful `connectRedis()` (used for readiness + shutdown). */
let redisConnectedAtStartup = false;

export const getRedis = () => {
  if (!redisClient) {
    redisClient = new Redis(env.redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      lazyConnect: true,
    });

    redisClient.on('error', (err) => {
      logger.error('Redis error:', err.message);
    });

    redisClient.on('connect', () => {
      logger.info('Redis connected');
    });
  }
  return redisClient;
};

export const connectRedis = async () => {
  const redis = getRedis();
  if (redis.status !== 'ready') {
    await redis.connect();
  }
  redisConnectedAtStartup = true;
  return redis;
};

/**
 * Readiness helper — if Redis was never connected at startup, treat as optional (degraded mode).
 * @returns {Promise<{ ok: boolean, checked: boolean, pingOk?: boolean }>}
 */
export const pingRedisIfConnected = async () => {
  if (!redisConnectedAtStartup) {
    return { ok: true, checked: false };
  }
  try {
    const r = getRedis();
    if (r.status !== 'ready') {
      return { ok: false, checked: true, pingOk: false };
    }
    const pong = await r.ping();
    const pingOk = pong === 'PONG';
    return { ok: pingOk, checked: true, pingOk };
  } catch {
    return { ok: false, checked: true, pingOk: false };
  }
};

export const closeRedis = async () => {
  if (!redisClient) return;
  try {
    if (redisClient.status !== 'end' && redisClient.status !== 'close') {
      await redisClient.quit();
    }
  } catch (err) {
    logger.warn('Redis quit failed, forcing disconnect:', err.message);
    redisClient.disconnect();
  } finally {
    redisClient = null;
    redisConnectedAtStartup = false;
  }
};

/**
 * @deprecated Prefer `services/cacheService.js` — thin re-exports for backward compatibility.
 */
export {
  get as cacheGet,
  set as cacheSet,
  delByPattern as cacheDel,
} from '../services/cacheService.js';
