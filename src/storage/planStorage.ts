import {
  DEFAULT_PLAN_SETTINGS,
  createDefaultSemesters,
  createStarterPlan,
  formatSemesterLabel,
  makeSemesterId,
} from '../domain/templates';
import type { SemesterNumber, SemesterSlot, StudyPlan } from '../domain/types';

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

export function removeModuleFromSemester(
  plan: StudyPlan,
  semesterId: string,
  moduleCode: string,
): StudyPlan {
  const code = normalizeCode(moduleCode);
  return {
    ...plan,
    semesters: plan.semesters.map((sem) =>
      sem.id === semesterId
        ? { ...sem, moduleCodes: sem.moduleCodes.filter((c) => c !== code) }
        : sem,
    ),
  };
}

export function moveModuleBetweenSemesters(
  plan: StudyPlan,
  fromSemesterId: string,
  toSemesterId: string,
  moduleCode: string,
): StudyPlan {
  if (fromSemesterId === toSemesterId) return plan;
  const removed = removeModuleFromSemester(plan, fromSemesterId, moduleCode);
  return addModuleToSemester(removed, toSemesterId, moduleCode);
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

export function parseStudyPlanJson(jsonText: string): StudyPlan {
  const raw = JSON.parse(jsonText) as Partial<StudyPlan>;
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.semesters)) {
    throw new Error('Invalid study plan JSON: missing semesters array.');
  }

  const semesters: SemesterSlot[] = raw.semesters.map((s) => ({
    id: String(s.id ?? makeSemesterId(Number(s.year ?? 1), (s.semester ?? 1) as SemesterNumber)),
    year: Number(s.year ?? 1),
    semester: Number(s.semester ?? 1) as SemesterNumber,
    label: String(
      s.label ?? formatSemesterLabel(Number(s.year ?? 1), (s.semester ?? 1) as SemesterNumber),
    ),
    moduleCodes: Array.isArray(s.moduleCodes)
      ? s.moduleCodes.map((c) => normalizeCode(String(c))).filter(Boolean)
      : [],
  }));

  return {
    version: 1,
    acadYear: typeof raw.acadYear === 'string' ? raw.acadYear : '2025/2026',
    programmeId: typeof raw.programmeId === 'string' ? raw.programmeId : 'cs-honours',
    customBuckets: Array.isArray(raw.customBuckets) ? raw.customBuckets : undefined,
    exemptions: Array.isArray(raw.exemptions)
      ? raw.exemptions.map((c) => normalizeCode(String(c))).filter(Boolean)
      : [],
    semesters: semesters.length > 0 ? sortSemesters(semesters) : createDefaultSemesters(4),
    customModules:
      raw.customModules && typeof raw.customModules === 'object' ? raw.customModules : {},
    settings: {
      ...DEFAULT_PLAN_SETTINGS,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
    },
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
