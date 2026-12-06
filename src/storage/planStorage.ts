import { getCurrentAcadYear, normalizeAcadYear } from '../domain/acadYear';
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
  if (!fromHasCode) return plan;

  const removed = removeModuleFromSemester(plan, fromSemesterId, code);
  return {
    ...removed,
    semesters: removed.semesters.map((sem) => {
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
  return {
    ...plan,
    semesters: plan.semesters.map((sem) =>
      sem.id === semesterId ? { ...sem, moduleCodes: [], completed: undefined } : sem,
    ),
  };
}

export function resetYear(plan: StudyPlan, year: number): StudyPlan {
  return {
    ...plan,
    semesters: plan.semesters.map((sem) =>
      sem.year === year ? { ...sem, moduleCodes: [], completed: undefined } : sem,
    ),
  };
}

export function removeSpecialTerm(plan: StudyPlan, semesterId: string): StudyPlan {
  return {
    ...plan,
    semesters: plan.semesters.filter(
      (sem) => !(sem.id === semesterId && sem.semester >= 3),
    ),
  };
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
    ...(s.completed ? { completed: true } : {}),
  }));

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
