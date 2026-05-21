import { describe, it, expect } from '@jest/globals';
import {
  buildKey,
  hashCacheKey,
  CACHE_TTL,
} from '../src/services/cacheService.js';
import { CACHE_PREFIX, CACHE_NAMESPACES } from '../src/constants/cache.js';

describe('cacheService utilities', () => {
  it('buildKey produces versioned prefix', () => {
    const key = buildKey(CACHE_NAMESPACES.FILES, 'user123', '0', 'abc');
    expect(key).toBe(`${CACHE_PREFIX}:files:user123:0:abc`);
  });

  it('hashCacheKey is stable for same input', () => {
    const query = { page: 1, limit: 20, sort: 'createdAt' };
    expect(hashCacheKey(query)).toBe(hashCacheKey(query));
    expect(hashCacheKey(query)).toHaveLength(16);
  });

  it('hashCacheKey differs for different queries', () => {
    expect(hashCacheKey({ page: 1 })).not.toBe(hashCacheKey({ page: 2 }));
  });

  it('exports TTL constants', () => {
    expect(CACHE_TTL.FILE_LIST).toBe(60);
    expect(CACHE_TTL.NOTIFICATIONS).toBe(120);
  });
});
