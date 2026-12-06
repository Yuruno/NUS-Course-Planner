import { getCurrentAcadYear, normalizeAcadYear } from '../domain/acadYear';
import {
  DEFAULT_PLAN_SETTINGS,
  createDefaultSemesters,
  createStarterPlan,
  formatSemesterLabel,
  makeSemesterId,
} from '../domain/templates';
import type {
  ModuleInfo,
  PlanSettings,
  RequirementBucket,
  SemesterNumber,
  SemesterSlot,
  StudyPlan,
} from '../domain/types';

export const PLAN_STORAGE_KEY = 'nus_planner_study_plan_v1';

export interface SimpleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

export function sortSemesters(semesters: SemesterSlot[]): SemesterSlot[] {
  return [...semesters].sort((a, b) => a.year - b.year || a.semester - b.semester);
}

export function addModuleToSemester(
  plan: StudyPlan,
  semesterId: string,
  moduleCode: string,
): StudyPlan {
  const code = normalizeCode(moduleCode);
  if (!code) return plan;
  return {
    ...plan,
    semesters: plan.semesters.map((sem) =>
      sem.id === semesterId && !sem.moduleCodes.includes(code)
        ? { ...sem, moduleCodes: [...sem.moduleCodes, code] }
        : sem,
    ),
  };
}

export function pruneUnusedCustomModules(plan: StudyPlan): StudyPlan {
  const customKeys = Object.keys(plan.customModules);
  if (customKeys.length === 0) return plan;

  const referenced = new Set<string>(plan.exemptions.map(normalizeCode));
  for (const sem of plan.semesters) {
    for (const code of sem.moduleCodes) {
      referenced.add(normalizeCode(code));
    }
  }

  let changed = false;
  const nextCustom: Record<string, ModuleInfo> = {};
  for (const key of customKeys) {
    if (referenced.has(normalizeCode(key))) {
      nextCustom[key] = plan.customModules[key];
    } else {
      changed = true;
    }
  }
  return changed ? { ...plan, customModules: nextCustom } : plan;
}

export function removeModuleFromSemester(
  plan: StudyPlan,
  semesterId: string,
  moduleCode: string,
): StudyPlan {
  const code = normalizeCode(moduleCode);
  return pruneUnusedCustomModules({
    ...plan,
    semesters: plan.semesters.map((sem) =>
      sem.id === semesterId
        ? { ...sem, moduleCodes: sem.moduleCodes.filter((c) => c !== code) }
        : sem,
    ),
  });
}

export function moveModuleBetweenSemesters(
  plan: StudyPlan,
  fromSemesterId: string,
  toSemesterId: string,
  moduleCode: string,
  targetIndex?: number,
): StudyPlan {
  const code = normalizeCode(moduleCode);
  if (!code) return plan;

  if (fromSemesterId === toSemesterId) {
    if (targetIndex === undefined) return plan;
    return {
      ...plan,
      semesters: plan.semesters.map((sem) => {
        if (sem.id !== fromSemesterId) return sem;
        const currentIndex = sem.moduleCodes.indexOf(code);
        if (currentIndex === -1) return sem;
        const without = sem.moduleCodes.filter((c) => c !== code);
        const adjustedIndex = currentIndex < targetIndex ? targetIndex - 1 : targetIndex;
        const clampedIndex = Math.max(0, Math.min(adjustedIndex, without.length));
        const nextCodes = [
          ...without.slice(0, clampedIndex),
          code,
          ...without.slice(clampedIndex),
        ];
        return { ...sem, moduleCodes: nextCodes };
      }),
    };
  }

  const fromHasCode = plan.semesters.some(
    (s) => s.id === fromSemesterId && s.moduleCodes.includes(code),
  );
  const toExists = plan.semesters.some((s) => s.id === toSemesterId);
  if (!fromHasCode || !toExists) return plan;

  return {
    ...plan,
    semesters: plan.semesters.map((sem) => {
      if (sem.id === fromSemesterId) {
        return { ...sem, moduleCodes: sem.moduleCodes.filter((c) => c !== code) };
      }
      if (sem.id !== toSemesterId) return sem;
      const existingIndex = sem.moduleCodes.indexOf(code);
      const baseCodes =
        existingIndex === -1
          ? sem.moduleCodes
          : sem.moduleCodes.filter((c) => c !== code);
      if (targetIndex === undefined) {
        return existingIndex === -1
          ? { ...sem, moduleCodes: [...baseCodes, code] }
          : sem;
      }
      const adjustedIndex =
        existingIndex !== -1 && existingIndex < targetIndex ? targetIndex - 1 : targetIndex;
      const clampedIndex = Math.max(0, Math.min(adjustedIndex, baseCodes.length));
      return {
        ...sem,
        moduleCodes: [
          ...baseCodes.slice(0, clampedIndex),
          code,
          ...baseCodes.slice(clampedIndex),
        ],
      };
    }),
  };
}

export function addNextYear(plan: StudyPlan): StudyPlan {
  const maxYear = plan.semesters.reduce((m, s) => Math.max(m, s.year), 0);
  const nextYear = maxYear + 1;
  const additions: SemesterSlot[] = [1, 2].map((sem) => ({
    id: makeSemesterId(nextYear, sem as SemesterNumber),
    year: nextYear,
    semester: sem as SemesterNumber,
    label: formatSemesterLabel(nextYear, sem as SemesterNumber),
    moduleCodes: [],
  }));
  return { ...plan, semesters: sortSemesters([...plan.semesters, ...additions]) };
}

export function addSpecialTerm(
  plan: StudyPlan,
  year: number,
  semester: 3 | 4,
): StudyPlan {
  const id = makeSemesterId(year, semester);
  if (plan.semesters.some((s) => s.id === id)) return plan;
  const slot: SemesterSlot = {
    id,
    year,
    semester,
    label: formatSemesterLabel(year, semester),
    moduleCodes: [],
  };
  return { ...plan, semesters: sortSemesters([...plan.semesters, slot]) };
}

export function toggleSemesterCompleted(plan: StudyPlan, semesterId: string): StudyPlan {
  return {
    ...plan,
    semesters: plan.semesters.map((sem) =>
      sem.id === semesterId
        ? { ...sem, completed: sem.completed ? undefined : true }
        : sem,
    ),
  };
}

export function resetSemester(plan: StudyPlan, semesterId: string): StudyPlan {
  return pruneUnusedCustomModules({
    ...plan,
    semesters: plan.semesters.map((sem) =>
      sem.id === semesterId ? { ...sem, moduleCodes: [], completed: undefined } : sem,
    ),
  });
}

export function resetYear(plan: StudyPlan, year: number): StudyPlan {
  return pruneUnusedCustomModules({
    ...plan,
    semesters: plan.semesters.map((sem) =>
      sem.year === year ? { ...sem, moduleCodes: [], completed: undefined } : sem,
    ),
  });
}

export function removeSpecialTerm(plan: StudyPlan, semesterId: string): StudyPlan {
  return pruneUnusedCustomModules({
    ...plan,
    semesters: plan.semesters.filter(
      (sem) => !(sem.id === semesterId && sem.semester >= 3),
    ),
  });
}

function sanitizeSemesterNumber(raw: unknown): SemesterNumber {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3 || n === 4) return n;
  return 1;
}

function sanitizePositiveInt(raw: unknown, fallback: number): number {
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

function sanitizeCustomBuckets(raw: unknown): RequirementBucket[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const buckets: RequirementBucket[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<RequirementBucket>;
    const patterns = Array.isArray(obj.patterns)
      ? obj.patterns.map((p) => normalizeCode(String(p))).filter(Boolean)
      : [];
    const targetMcs = Number(obj.targetMcs);
    const minLevel =
      obj.minLevel !== undefined && Number.isFinite(Number(obj.minLevel))
        ? Number(obj.minLevel)
        : undefined;
    buckets.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `bucket-${i + 1}`,
      name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : `Requirement ${i + 1}`,
      targetMcs: Number.isFinite(targetMcs) && targetMcs >= 0 ? targetMcs : 0,
      patterns,
      ...(minLevel !== undefined ? { minLevel } : {}),
    });
  }
  return buckets;
}

function sanitizeCustomModules(raw: unknown): Record<string, ModuleInfo> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, ModuleInfo> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const obj = val as Partial<ModuleInfo>;
    const code = normalizeCode(typeof obj.moduleCode === 'string' && obj.moduleCode ? obj.moduleCode : key);
    if (!code) continue;
    const semesterData = Array.isArray(obj.semesterData)
      ? obj.semesterData
          .filter((s): s is NonNullable<typeof s> => Boolean(s && typeof s === 'object'))
          .map((s) => ({
            semester: sanitizeSemesterNumber(s.semester),
            ...(typeof s.examDate === 'string' ? { examDate: s.examDate } : {}),
            ...(typeof s.examDuration === 'number' && Number.isFinite(s.examDuration)
              ? { examDuration: s.examDuration }
              : {}),
          }))
      : [];
    result[code] = {
      ...obj,
      moduleCode: code,
      title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : code,
      moduleCredit:
        obj.moduleCredit !== undefined && String(obj.moduleCredit).trim()
          ? String(obj.moduleCredit).trim()
          : '4',
      semesterData,
      isCustom: obj.isCustom ?? true,
    };
  }
  return result;
}

function sanitizeSettings(raw: unknown): PlanSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_PLAN_SETTINGS };
  }
  const obj = raw as Partial<PlanSettings>;
  const pick = (val: unknown, fallback: number) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  return {
    minRegularMcs: pick(obj.minRegularMcs, DEFAULT_PLAN_SETTINGS.minRegularMcs),
    maxRegularMcs: pick(obj.maxRegularMcs, DEFAULT_PLAN_SETTINGS.maxRegularMcs),
    overloadThresholdMcs: pick(obj.overloadThresholdMcs, DEFAULT_PLAN_SETTINGS.overloadThresholdMcs),
  };
}

export function parseStudyPlanJson(jsonText: string): StudyPlan {
  const raw = JSON.parse(jsonText) as Partial<StudyPlan>;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.semesters)) {
    throw new Error('Invalid study plan JSON: missing semesters array.');
  }

  const seenSemesterIds = new Set<string>();
  const semesters: SemesterSlot[] = [];
  for (const s of raw.semesters) {
    if (!s || typeof s !== 'object') continue;
    const year = sanitizePositiveInt(s.year, 1);
    const semester = sanitizeSemesterNumber(s.semester);
    const id =
      typeof s.id === 'string' && s.id.trim() ? s.id.trim() : makeSemesterId(year, semester);
    if (seenSemesterIds.has(id)) continue;
    seenSemesterIds.add(id);

    const moduleCodes = Array.isArray(s.moduleCodes)
      ? Array.from(new Set(s.moduleCodes.map((c) => normalizeCode(String(c))).filter(Boolean)))
      : [];

    semesters.push({
      id,
      year,
      semester,
      label:
        typeof s.label === 'string' && s.label.trim()
          ? s.label.trim()
          : formatSemesterLabel(year, semester),
      moduleCodes,
      ...(s.completed ? { completed: true } : {}),
    });
  }

  const acadYear =
    typeof raw.acadYear === 'string' && raw.acadYear.trim()
      ? normalizeAcadYear(raw.acadYear)
      : getCurrentAcadYear();
  const cohortYear =
    typeof raw.cohortYear === 'string' && raw.cohortYear.trim()
      ? normalizeAcadYear(raw.cohortYear)
      : acadYear;

  return {
    version: 2,
    cohortYear,
    acadYear,
    programmeId: typeof raw.programmeId === 'string' ? raw.programmeId : 'cs-honours',
    customBuckets: sanitizeCustomBuckets(raw.customBuckets),
    exemptions: Array.isArray(raw.exemptions)
      ? Array.from(new Set(raw.exemptions.map((c) => normalizeCode(String(c))).filter(Boolean)))
      : [],
    semesters: semesters.length > 0 ? sortSemesters(semesters) : createDefaultSemesters(4),
    customModules: sanitizeCustomModules(raw.customModules),
    settings: sanitizeSettings(raw.settings),
  };
}

export function loadPlanFromStorage(storage?: SimpleStorage): StudyPlan {
  if (!storage) return createStarterPlan();
  try {
    const raw = storage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return createStarterPlan();
    return parseStudyPlanJson(raw);
  } catch {
    return createStarterPlan();
  }
}

export function savePlanToStorage(plan: StudyPlan, storage?: SimpleStorage): void {
  if (!storage) return;
  try {
    storage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // ignore quota errors
  }
}
