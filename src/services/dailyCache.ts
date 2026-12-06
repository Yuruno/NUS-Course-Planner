export interface CacheStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
}

interface StoredEnvelope<T> {
  date: string;
  data: T;
}

export interface CacheFetchResult<T> {
  data: T;
  date: string;
  source: 'cache' | 'network' | 'stale-cache';
}

export function getSingaporeDateKey(now: Date = new Date()): string {
  const sgtMs = now.getTime() + 8 * 60 * 60 * 1000;
  return new Date(sgtMs).toISOString().slice(0, 10);
}

const DEFAULT_PREFIX = 'nus_planner_daily:';

export class DailyCache {
  private readonly memory = new Map<string, StoredEnvelope<unknown>>();
  private readonly inflight = new Map<string, Promise<CacheFetchResult<unknown>>>();
  private readonly storage?: CacheStorageLike;
  private readonly prefix: string;

  constructor(storage?: CacheStorageLike, prefix = DEFAULT_PREFIX) {
    this.storage = storage;
    this.prefix = prefix;
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  private readEnvelope<T>(key: string): StoredEnvelope<T> | null {
    const mem = this.memory.get(key) as StoredEnvelope<T> | undefined;
    if (mem) return mem;

    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(this.fullKey(key));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredEnvelope<T>;
      if (parsed && typeof parsed.date === 'string' && 'data' in parsed) {
        this.memory.set(key, parsed);
        return parsed;
      }
    } catch {
      // ignore corrupted storage entries
    }
    return null;
  }

  getFresh<T>(key: string, today: string = getSingaporeDateKey()): T | null {
    const env = this.readEnvelope<T>(key);
    if (!env || env.date !== today) return null;
    return env.data;
  }

  getStale<T>(key: string): StoredEnvelope<T> | null {
    return this.readEnvelope<T>(key);
  }

  set<T>(key: string, data: T, today: string = getSingaporeDateKey()): void {
    const env: StoredEnvelope<T> = { date: today, data };
    this.memory.set(key, env);
    if (!this.storage) return;
    try {
      this.storage.setItem(this.fullKey(key), JSON.stringify(env));
    } catch {
      // If quota is exceeded, prune old entries and retry once
      this.pruneOldEntries(today);
      try {
        this.storage.setItem(this.fullKey(key), JSON.stringify(env));
      } catch {
        // ignore if still full
      }
    }
  }

  pruneOldEntries(today: string = getSingaporeDateKey()): number {
    let removed = 0;
    for (const [key, env] of this.memory.entries()) {
      if (env.date !== today) {
        this.memory.delete(key);
        removed += 1;
      }
    }
    if (!this.storage) return removed;

    const keysToDelete: string[] = [];
    for (let i = 0; i < this.storage.length; i += 1) {
      const full = this.storage.key(i);
      if (!full || !full.startsWith(this.prefix)) continue;
      try {
        const raw = this.storage.getItem(full);
        if (!raw) {
          keysToDelete.push(full);
          continue;
        }
        const parsed = JSON.parse(raw) as { date?: string };
        if (parsed.date !== today) {
          keysToDelete.push(full);
        }
      } catch {
        keysToDelete.push(full);
      }
    }

    for (const full of keysToDelete) {
      try {
        this.storage.removeItem(full);
        removed += 1;
      } catch {
        // ignore
      }
    }
    return removed;
  }

  async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    today: string = getSingaporeDateKey(),
  ): Promise<CacheFetchResult<T>> {
    const cached = this.getFresh<T>(key, today);
    if (cached !== null) {
      return { data: cached, date: today, source: 'cache' };
    }

    const inflightKey = `${today}:${key}`;
    const existing = this.inflight.get(inflightKey) as
      | Promise<CacheFetchResult<T>>
      | undefined;
    if (existing) return existing;

    const promise = (async (): Promise<CacheFetchResult<T>> => {
      try {
        const fresh = await fetcher();
        this.set(key, fresh, today);
        return { data: fresh, date: today, source: 'network' };
      } catch (err) {
        const stale = this.getStale<T>(key);
        if (stale) {
          return { data: stale.data, date: stale.date, source: 'stale-cache' };
        }
        throw err;
      } finally {
        this.inflight.delete(inflightKey);
      }
    })();

    this.inflight.set(inflightKey, promise as Promise<CacheFetchResult<unknown>>);
    return promise;
  }
}
