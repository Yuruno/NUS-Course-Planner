import type {
  ModuleInfo,
  PlanSettings,
  SemesterNumber,
  SemesterSlot,
  ValidationIssue,
} from './types';

export function parseModuleCredits(mod: Pick<ModuleInfo, 'moduleCredit'> | undefined): number {
  if (!mod) return 4;
  const parsed = Number.parseFloat(mod.moduleCredit);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 4;
}

export function computeWeeklyWorkloadHours(
  workload: number[] | string | undefined,
): number | null {
  if (!workload) return null;
  if (Array.isArray(workload)) {
    if (workload.length === 0) return null;
    const sum = workload.reduce((acc, n) => acc + (Number.isFinite(n) ? n : 0), 0);
    return Math.round(sum * 10) / 10;
  }
  const parts = workload
    .split(/[-,\s]+/)
    .map((p) => Number.parseFloat(p))
    .filter((n) => Number.isFinite(n));
  if (parts.length === 0) return null;
  const sum = parts.reduce((acc, n) => acc + n, 0);
  return Math.round(sum * 10) / 10;
}

export function isOfferedInSemester(
  mod: Pick<ModuleInfo, 'semesterData' | 'isCustom'> | undefined,
  semester: SemesterNumber,
): boolean {
  if (!mod || mod.isCustom || mod.semesterData.length === 0) return true;
  return mod.semesterData.some((s) => s.semester === semester);
}

export function formatSemesterName(semester: SemesterNumber): string {
  if (semester === 1) return 'Semester 1';
  if (semester === 2) return 'Semester 2';
  if (semester === 3) return 'Special Term I';
  return 'Special Term II';
}

export interface ExamWindow {
  moduleCode: string;
  startMs: number;
  endMs: number;
  isoStart: string;
  durationMins: number;
}

export function findExamClashesInSemester(
  semesterId: string,
  semesterNumber: SemesterNumber,
  modules: ModuleInfo[],
): ValidationIssue[] {
  const windows: ExamWindow[] = [];
  const seenCodes = new Set<string>();

  for (const mod of modules) {
    const code = mod.moduleCode.trim().toUpperCase();
    if (!code || seenCodes.has(code)) continue;
    seenCodes.add(code);

    const offering = mod.semesterData.find((s) => s.semester === semesterNumber);
    if (!offering?.examDate) continue;
    const startMs = Date.parse(offering.examDate);
    if (!Number.isFinite(startMs)) continue;
    const durationMins =
      typeof offering.examDuration === 'number' && offering.examDuration > 0
        ? offering.examDuration
        : 120;
    windows.push({
      moduleCode: code,
      startMs,
      endMs: startMs + durationMins * 60_000,
      isoStart: offering.examDate,
      durationMins,
    });
  }

  const issues: ValidationIssue[] = [];
  for (let i = 0; i < windows.length; i += 1) {
    for (let j = i + 1; j < windows.length; j += 1) {
      const a = windows[i];
      const b = windows[j];
      if (a.startMs < b.endMs && b.startMs < a.endMs) {
        issues.push({
          id: `exam-clash:${semesterId}:${a.moduleCode}:${b.moduleCode}`,
          severity: 'error',
          category: 'exam-clash',
          semesterId,
          moduleCode: a.moduleCode,
          relatedModuleCodes: [a.moduleCode, b.moduleCode],
          title: `Exam clash in ${semesterId}: ${a.moduleCode} & ${b.moduleCode}`,
          detail: `${a.moduleCode} and ${b.moduleCode} have overlapping exam times on ${a.isoStart.slice(0, 10)}.`,
        });
      }
    }
  }
  return issues;
}

export function checkSemesterMcLoad(
  slot: SemesterSlot,
  totalMcs: number,
  settings: PlanSettings,
): string | undefined {
  if (slot.moduleCodes.length === 0) return undefined;

  if (slot.semester === 1 || slot.semester === 2) {
    if (totalMcs > settings.overloadThresholdMcs) {
      return `Overload (${totalMcs} MCs > ${settings.overloadThresholdMcs} MCs; may need approval)`;
    }
    if (totalMcs > settings.maxRegularMcs) {
      return `Heavy load (${totalMcs} MCs > ${settings.maxRegularMcs} MCs)`;
    }
    if (totalMcs < settings.minRegularMcs) {
      return `Underload (${totalMcs} MCs < ${settings.minRegularMcs} MCs)`;
    }
    return undefined;
  }

  if (totalMcs > 12) {
    return `High Special Term load (${totalMcs} MCs)`;
  }
  return undefined;
}
