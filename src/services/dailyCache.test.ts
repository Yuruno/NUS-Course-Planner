import { describe, expect, it, vi } from 'vitest';
import {
  DailyCache,
  getSingaporeDateKey,
  type CacheStorageLike,
} from './dailyCache';

function createMemoryStorage(): CacheStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
    key: (i) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
  };
}

describe('getSingaporeDateKey', () => {
  it('computes calendar date in UTC+8 (SGT)', () => {
    // 2026-12-06 16:30:00Z is 2026-12-07 00:30:00 SGT
    const date = new Date('2026-12-06T16:30:00.000Z');
    expect(getSingaporeDateKey(date)).toBe('2026-12-07');
  });
});

describe('DailyCache', () => {
  it('fetches only once per calendar day and serves subsequent calls from cache', async () => {
    const cache = new DailyCache(createMemoryStorage());
    const fetcher = vi.fn(async () => ({ count: 42 }));

    const first = await cache.getOrFetch('list', fetcher, '2026-12-06');
    const second = await cache.getOrFetch('list', fetcher, '2026-12-06');

    expect(first).toEqual({ data: { count: 42 }, date: '2026-12-06', source: 'network' });
    expect(second).toEqual({ data: { count: 42 }, date: '2026-12-06', source: 'cache' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('refetches on a new calendar day and falls back to stale cache on network error', async () => {
    const cache = new DailyCache(createMemoryStorage());
    let fail = false;
    const fetcher = vi.fn(async () => {
      if (fail) throw new Error('offline');
      return ['CS1101S'];
    });

    await cache.getOrFetch('modules', fetcher, '2026-12-06');
    fail = true;

    const nextDayOffline = await cache.getOrFetch('modules', fetcher, '2026-12-07');
    expect(nextDayOffline).toEqual({
      data: ['CS1101S'],
      date: '2026-12-06',
      source: 'stale-cache',
    });
  });

  it('deduplicates concurrent in-flight requests', async () => {
    const cache = new DailyCache(createMemoryStorage());
    const fetcher = vi.fn(async () => 'payload');

    const [a, b] = await Promise.all([
      cache.getOrFetch('same', fetcher, '2026-12-06'),
      cache.getOrFetch('same', fetcher, '2026-12-06'),
    ]);

    expect(a.data).toBe('payload');
    expect(b.data).toBe('payload');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('prunes entries from prior days', () => {
    const storage = createMemoryStorage();
    const cache = new DailyCache(storage);
    cache.set('old-key', 1, '2026-12-05');
    cache.set('new-key', 2, '2026-12-06');

    const removed = cache.pruneOldEntries('2026-12-06');
    expect(removed).toBeGreaterThanOrEqual(1);
    expect(cache.getFresh('old-key', '2026-12-06')).toBeNull();
    expect(cache.getFresh('new-key', '2026-12-06')).toBe(2);
  });
});
