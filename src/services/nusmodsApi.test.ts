import { describe, expect, it, vi } from 'vitest';
import { DailyCache } from './dailyCache';
import { fetchModuleInfo, fetchModuleList, getModulePrefix } from './nusmodsApi';

describe('getModulePrefix', () => {
  it('extracts leading department letters', () => {
    expect(getModulePrefix('CS2040S')).toBe('CS');
    expect(getModulePrefix('GEA1000')).toBe('GEA');
    expect(getModulePrefix('ma1521')).toBe('MA');
  });
});

describe('fetchModuleList', () => {
  it('caches moduleList for the day and prefers static snapshot when present', async () => {
    const cache = new DailyCache();
    const fetchImpl = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('/data/2025-2026/moduleList.json')) {
        return new Response(
          JSON.stringify([{ moduleCode: 'CS1101S', title: 'Programming Methodology', semesters: [1] }]),
          { status: 200 },
        );
      }
      return new Response('Not found', { status: 404 });
    });

    const first = await fetchModuleList('2025-2026', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      cache,
      staticBaseUrl: './',
      today: '2026-12-06',
    });
    const second = await fetchModuleList('2025-2026', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      cache,
      staticBaseUrl: './',
      today: '2026-12-06',
    });

    expect(first.data).toHaveLength(1);
    expect(first.source).toBe('network');
    expect(second.source).toBe('cache');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('falls back to live NUSMods API if static snapshot is unavailable', async () => {
    const cache = new DailyCache();
    const fetchImpl = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).startsWith('https://api.nusmods.com/v2/2025-2026/moduleList.json')) {
        return new Response(
          JSON.stringify([{ moduleCode: 'MA1521', title: 'Calculus for Computing', semesters: [1, 2] }]),
          { status: 200 },
        );
      }
      return new Response('Missing', { status: 404 });
    });

    const res = await fetchModuleList('2025-2026', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      cache,
      staticBaseUrl: './',
      today: '2026-12-06',
    });

    expect(res.data[0].moduleCode).toBe('MA1521');
  });
});

describe('fetchModuleInfo', () => {
  it('loads static prefix shard once per day and serves other modules in same prefix from cache', async () => {
    const cache = new DailyCache();
    const fetchImpl = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('/data/2025-2026/prefixes/CS.json')) {
        return new Response(
          JSON.stringify({
            CS1101S: { moduleCode: 'CS1101S', title: 'PM', moduleCredit: '4', semesterData: [{ semester: 1 }] },
            CS2040S: { moduleCode: 'CS2040S', title: 'DSA', moduleCredit: '4', semesterData: [{ semester: 1 }, { semester: 2 }] },
          }),
          { status: 200 },
        );
      }
      return new Response('Not found', { status: 404 });
    });

    const m1 = await fetchModuleInfo('2025-2026', 'CS1101S', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      cache,
      staticBaseUrl: './',
      today: '2026-12-06',
    });
    const m2 = await fetchModuleInfo('2025-2026', 'CS2040S', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      cache,
      staticBaseUrl: './',
      today: '2026-12-06',
    });

    expect(m1.data.moduleCode).toBe('CS1101S');
    expect(m2.data.moduleCode).toBe('CS2040S');
    expect(m2.source).toBe('cache');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('caches live NUSMods module lookups daily when static shard is absent', async () => {
    const cache = new DailyCache();
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          moduleCode: 'CS2040S',
          title: 'Data Structures and Algorithms',
          moduleCredit: '4',
          semesterData: [{ semester: 1, timetable: [{ day: 'Monday' }] }],
        }),
        { status: 200 },
      ),
    );

    const first = await fetchModuleInfo('2025-2026', 'cs2040s', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      cache,
      today: '2026-12-06',
    });
    const second = await fetchModuleInfo('2025-2026', 'CS2040S', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      cache,
      today: '2026-12-06',
    });

    expect(first.data.moduleCode).toBe('CS2040S');
    expect(second.source).toBe('cache');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('falls back to live API without caching when static shard returns invalid JSON shape', async () => {
    const cache = new DailyCache();
    const fetchImpl = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('/data/2025-2026/prefixes/CS.json')) {
        return new Response(JSON.stringify(null), { status: 200 });
      }
      if (String(url).includes('/modules/CS2040S.json')) {
        return new Response(
          JSON.stringify({
            moduleCode: 'CS2040S',
            title: 'Data Structures and Algorithms',
            moduleCredit: '4',
            semesterData: [{ semester: 1 }],
          }),
          { status: 200 },
        );
      }
      return new Response('Not found', { status: 404 });
    });

    const res = await fetchModuleInfo('2025-2026', 'CS2040S', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      cache,
      staticBaseUrl: './',
      today: '2026-12-06',
    });

    expect(res.data.moduleCode).toBe('CS2040S');
    expect(cache.getFresh('nusmods:2025-2026:prefix:CS', '2026-12-06')).toBeNull();
  });
});
