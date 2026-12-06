import { getCatalogKey, resolveSemesterAcadYear } from './acadYear';
import { FALLBACK_MODULES } from './fallbackModules';
import { findPreclusionConflicts } from './preclusion';
import { evaluateRequirements, type ModuleCreditEntry } from './requirements';
import {
  checkSemesterMcLoad,
  computeWeeklyWorkloadHours,
  findExamClashesInSemester,
  parseModuleCredits,
} from './scheduleChecks';
import { getProgrammeForCohort } from './templates';
import type {
  ModuleInfo,
  ModuleValidation,
  PlanValidationResult,
  SemesterSlot,
  SemesterValidation,
  StudyPlan,
  ValidationIssue,
} from './types';
import {
  buildSymmetricPreclusions,
  pickStatusLabel,
  validateSingleModule,
} from './validateModule';

export function resolveModuleForAcadYear(
  code: string,
  plan: StudyPlan,
  catalog: Record<string, ModuleInfo>,
  acadYear?: string,
): ModuleInfo | undefined {
  const upper = code.trim().toUpperCase();
  if (plan.customModules[upper]) return plan.customModules[upper];
  if (acadYear) {
    const bySemAy = catalog[getCatalogKey(acadYear, upper)];
    if (bySemAy) return bySemAy;
  }
  return (
    catalog[getCatalogKey(plan.acadYear, upper)] ??
    catalog[upper] ??
    FALLBACK_MODULES[upper]
  );
}

function sortSemestersChronologically(semesters: SemesterSlot[]): SemesterSlot[] {
  return [...semesters].sort((a, b) => a.year - b.year || a.semester - b.semester);
}

export function validatePlan(
  plan: StudyPlan,
  catalog: Record<string, ModuleInfo> = {},
): PlanValidationResult {
  const orderedSemesters = sortSemestersChronologically(plan.semesters);
  const exemptionsSet = new Set(
    plan.exemptions.map((c) => c.trim().toUpperCase()).filter(Boolean),
  );

  const codeOccurrences = new Map<string, string[]>();
  const codeFirstAcadYear = new Map<string, string>();
  for (const sem of orderedSemesters) {
    const semAcadYear = resolveSemesterAcadYear(plan.cohortYear, sem.year, plan.acadYear);
    for (const rawCode of sem.moduleCodes) {
      const code = rawCode.trim().toUpperCase();
      if (!code) continue;
      const list = codeOccurrences.get(code) ?? [];
      list.push(sem.id);
      codeOccurrences.set(code, list);
      if (!codeFirstAcadYear.has(code)) {
        codeFirstAcadYear.set(code, semAcadYear);
      }
    }
  }

  const allCodesSet = new Set<string>(exemptionsSet);
  for (const code of codeOccurrences.keys()) allCodesSet.add(code);

  const symmetricPreclusions = buildSymmetricPreclusions(
    allCodesSet,
    (code) =>
      resolveModuleForAcadYear(code, plan, catalog, codeFirstAcadYear.get(code) ?? plan.cohortYear),
    findPreclusionConflicts,
  );

  const priorModules = new Set<string>(exemptionsSet);
  const issues: ValidationIssue[] = [];
  const moduleResults: Record<string, ModuleValidation> = {};
  const semesterResults: Record<string, SemesterValidation> = {};
  const requirementEntries: ModuleCreditEntry[] = [];
  const countedTotalMcCodes = new Set<string>();
  let totalMcs = 0;
  let plannedModuleCount = 0;

  for (const code of exemptionsSet) {
    const mod = resolveModuleForAcadYear(code, plan, catalog, plan.cohortYear);
    const mcs = parseModuleCredits(mod);
    if (!countedTotalMcCodes.has(code)) {
      countedTotalMcCodes.add(code);
      totalMcs += mcs;
    }
    requirementEntries.push({ moduleCode: code, mcs });
  }

  for (const sem of orderedSemesters) {
    const semAcadYear = resolveSemesterAcadYear(plan.cohortYear, sem.year, plan.acadYear);
    const semIssues: ValidationIssue[] = [];
    const semModules: ModuleInfo[] = [];
    let semMcs = 0;
    let weeklySum = 0;
    let hasWorkload = false;

    const currentAndPrior = new Set<string>(priorModules);
    for (const raw of sem.moduleCodes) {
      currentAndPrior.add(raw.trim().toUpperCase());
    }

    for (const rawCode of sem.moduleCodes) {
      const code = rawCode.trim().toUpperCase();
      if (!code) continue;
      plannedModuleCount += 1;

      const mod = resolveModuleForAcadYear(code, plan, catalog, semAcadYear);
      const mcs = parseModuleCredits(mod);
      semMcs += mcs;
      if (!countedTotalMcCodes.has(code)) {
        countedTotalMcCodes.add(code);
        totalMcs += mcs;
      }
      requirementEntries.push({ moduleCode: code, mcs });

      if (mod) {
        semModules.push(mod);
        const wk = computeWeeklyWorkloadHours(mod.workload);
        if (wk !== null) {
          weeklySum += wk;
          hasWorkload = true;
        }
      }

      const modValidation = validateSingleModule({
        code,
        sem,
        mod,
        exemptionsSet,
        codeOccurrences,
        priorModules,
        currentAndPrior,
        symmetricPreclusions,
      });
      moduleResults[`${sem.id}-${code}`] = modValidation;
      issues.push(...modValidation.issues);
    }

    let mcLoadWarning: string | undefined;
    if (!sem.completed) {
      const examClashes = findExamClashesInSemester(sem.id, sem.semester, semModules);
      for (const clash of examClashes) {
        semIssues.push(clash);
        issues.push(clash);
        for (const mv of Object.values(moduleResults)) {
          const matchesClash = clash.relatedModuleCodes
            ? clash.relatedModuleCodes.includes(mv.moduleCode)
            : clash.moduleCode === mv.moduleCode;
          if (mv.semesterId === sem.id && matchesClash) {
            mv.issues.push(clash);
            const updated = pickStatusLabel(mv.issues);
            mv.status = updated.status;
            mv.statusLabel = updated.label;
          }
        }
      }

      mcLoadWarning = checkSemesterMcLoad(sem, semMcs, plan.settings);
      if (mcLoadWarning) {
        const loadIssue: ValidationIssue = {
          id: `mc-load:${sem.id}`,
          severity: 'warn',
          category: 'mc-load',
          semesterId: sem.id,
          title: `${sem.id}: ${mcLoadWarning}`,
          detail: `Recommended regular semester load is ${plan.settings.minRegularMcs}–${plan.settings.maxRegularMcs} MCs.`,
        };
        semIssues.push(loadIssue);
        issues.push(loadIssue);
      }
    }

    semesterResults[sem.id] = {
      semesterId: sem.id,
      totalMcs: semMcs,
      weeklyHours: hasWorkload ? Math.round(weeklySum * 10) / 10 : null,
      mcLoadWarning,
      issues: semIssues,
    };

    for (const rawCode of sem.moduleCodes) {
      priorModules.add(rawCode.trim().toUpperCase());
    }
  }

  const programme = getProgrammeForCohort(plan.programmeId, plan.cohortYear);
  const buckets = plan.customBuckets ?? programme.buckets;
  const requirementProgress = evaluateRequirements(buckets, requirementEntries);

  issues.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));

  return {
    totalMcs,
    plannedModuleCount,
    issues,
    errorCount: issues.filter((i) => i.severity === 'error').length,
    warningCount: issues.filter((i) => i.severity === 'warn').length,
    moduleResults,
    semesterResults,
    requirementProgress,
  };
}
