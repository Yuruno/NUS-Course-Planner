import type { ModuleInfo, ModuleListItem, PrereqTree, SemesterNumber } from '../domain/types';
import { DailyCache, getSingaporeDateKey, type CacheFetchResult } from './dailyCache';

const NUSMODS_API_BASE = 'https://api.nusmods.com/v2';

export interface NusmodsClientOptions {
  fetchImpl?: typeof fetch;
  cache?: DailyCache;
  staticBaseUrl?: string;
  today?: string;
}

export function getModulePrefix(moduleCode: string): string {
  const match = moduleCode.trim().toUpperCase().match(/^[A-Z]+/);
  return match ? match[0] : 'OTHER';
}

export function normalizeModuleInfo(raw: Record<string, unknown>): ModuleInfo {
  const rawSemesterData = Array.isArray(raw.semesterData) ? raw.semesterData : [];
  const semesterData = rawSemesterData
    .map((entry) => {
      const obj = entry as Record<string, unknown>;
      const sem = Number(obj.semester) as SemesterNumber;
      if (![1, 2, 3, 4].includes(sem)) return null;
      return {
        semester: sem,
        examDate: typeof obj.examDate === 'string' ? obj.examDate : undefined,
        examDuration: typeof obj.examDuration === 'number' ? obj.examDuration : undefined,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  return {
    moduleCode: String(raw.moduleCode ?? '').toUpperCase(),
    title: String(raw.title ?? ''),
    moduleCredit: String(raw.moduleCredit ?? '4'),
    department: typeof raw.department === 'string' ? raw.department : undefined,
    faculty: typeof raw.faculty === 'string' ? raw.faculty : undefined,
    description: typeof raw.description === 'string' ? raw.description : undefined,
    prerequisite: typeof raw.prerequisite === 'string' ? raw.prerequisite : undefined,
    prerequisiteRule:
      typeof raw.prerequisiteRule === 'string' ? raw.prerequisiteRule : undefined,
    preclusion: typeof raw.preclusion === 'string' ? raw.preclusion : undefined,
    preclusionRule:
      typeof raw.preclusionRule === 'string' ? raw.preclusionRule : undefined,
    corequisite: typeof raw.corequisite === 'string' ? raw.corequisite : undefined,
    corequisiteRule:
      typeof raw.corequisiteRule === 'string' ? raw.corequisiteRule : undefined,
    prereqTree: raw.prereqTree as PrereqTree | undefined,
    fulfillRequirements: Array.isArray(raw.fulfillRequirements)
      ? (raw.fulfillRequirements as string[])
      : undefined,
    workload:
      Array.isArray(raw.workload) || typeof raw.workload === 'string'
        ? (raw.workload as number[] | string)
        : undefined,
    attributes:
      raw.attributes && typeof raw.attributes === 'object'
        ? (raw.attributes as ModuleInfo['attributes'])
        : undefined,
    semesterData,
  };
}

function getDefaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

export const defaultDailyCache = new DailyCache(getDefaultStorage());

function joinStaticUrl(baseUrl: string, path: string): string {
  const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalized}${path.replace(/^\/+/, '')}`;
}


export async function fetchModuleList(
  acadYear: string,
  options: NusmodsClientOptions = {},
): Promise<CacheFetchResult<ModuleListItem[]>> {
  const fetchFn = options.fetchImpl ?? fetch;
  const cache = options.cache ?? defaultDailyCache;
  const today = options.today ?? getSingaporeDateKey();
  const key = `nusmods:${acadYear}:moduleList`;

  return cache.getOrFetch(
    key,
    async () => {
      if (options.staticBaseUrl) {
        try {
          const staticRes = await fetchFn(
            joinStaticUrl(options.staticBaseUrl, `data/${acadYear}/moduleList.json`),
          );
          if (staticRes.ok) {
            const parsed = await staticRes.json();
            if (Array.isArray(parsed)) return parsed as ModuleListItem[];
          }
        } catch {
          // fall back to live NUSMods API
        }
      }

      const res = await fetchFn(`${NUSMODS_API_BASE}/${acadYear}/moduleList.json`);
      if (!res.ok) {
        throw new Error(`Failed to fetch NUSMods moduleList (${res.status})`);
      }
      return (await res.json()) as ModuleListItem[];
    },
    today,
  );
}

export async function fetchModuleInfo(
  acadYear: string,
  moduleCode: string,
  options: NusmodsClientOptions = {},
): Promise<CacheFetchResult<ModuleInfo>> {
  const code = moduleCode.trim().toUpperCase();
  const fetchFn = options.fetchImpl ?? fetch;
  const cache = options.cache ?? defaultDailyCache;
  const today = options.today ?? getSingaporeDateKey();
  const prefix = getModulePrefix(code);

  const shardKey = `nusmods:${acadYear}:prefix:${prefix}`;
  const cachedShard = cache.getFresh<Record<string, ModuleInfo>>(shardKey, today);
  if (cachedShard && cachedShard[code]) {
    return { data: cachedShard[code], date: today, source: 'cache' };
  }

  if (options.staticBaseUrl) {
    try {
      const shardResult = await cache.getOrFetch(
        shardKey,
        async () => {
          const res = await fetchFn(
            joinStaticUrl(options.staticBaseUrl!, `data/${acadYear}/prefixes/${prefix}.json`),
          );
          if (!res.ok) throw new Error(`Static shard ${prefix} not found`);
          const parsed = (await res.json()) as unknown;
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error(`Invalid static shard ${prefix}`);
          }
          const normalized: Record<string, ModuleInfo> = {};
          for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
            const info = normalizeModuleInfo(v as Record<string, unknown>);
            if (info.moduleCode) {
              normalized[info.moduleCode] = info;
            } else if (k) {
              normalized[k.trim().toUpperCase()] = { ...info, moduleCode: k.trim().toUpperCase() };
            }
          }
          return normalized;
        },
        today,
      );
      if (shardResult.data[code]) {
        return {
          data: shardResult.data[code],
          date: shardResult.date,
          source: shardResult.source,
        };
      }
    } catch {
      // fall back to individual module endpoint
    }
  }

  return cache.getOrFetch(
    `nusmods:${acadYear}:module:${code}`,
    async () => {
      const res = await fetchFn(`${NUSMODS_API_BASE}/${acadYear}/modules/${code}.json`);
      if (!res.ok) {
        throw new Error(`Failed to fetch ${code} (${res.status})`);
      }
      const raw = (await res.json()) as Record<string, unknown>;
      return normalizeModuleInfo(raw);
    },
    today,
  );
}

