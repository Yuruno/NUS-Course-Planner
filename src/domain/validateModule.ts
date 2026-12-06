import { checkCorequisites } from './corequisite';
import { describeMissingPrereqs, evaluatePrereqTree } from './prereq';
import { formatSemesterName, isOfferedInSemester } from './scheduleChecks';
import type {
  ModuleInfo,
  ModuleStatus,
  ModuleValidation,
  SemesterSlot,
  ValidationIssue,
} from './types';

export function pickStatusLabel(issues: ValidationIssue[]): {
  status: ModuleStatus;
  label: string;
} {
  const err = issues.find((i) => i.severity === 'error');
  if (err) {
    if (err.category === 'preclusion') return { status: 'error', label: 'Preclusion' };
    if (err.category === 'prereq') return { status: 'error', label: 'Prereq' };
    if (err.category === 'exam-clash') return { status: 'error', label: 'Exam Clash' };
    if (err.category === 'duplicate') return { status: 'error', label: 'Duplicate' };
    return { status: 'error', label: 'Coreq' };
  }
  const warn = issues.find((i) => i.severity === 'warn');
  if (warn) {
    if (warn.category === 'offering') return { status: 'warn', label: 'Offering?' };
    if (warn.category === 'coreq') return { status: 'warn', label: 'Coreq' };
    return { status: 'warn', label: 'Warning' };
  }
  return { status: 'ok', label: 'OK' };
}

export interface ValidateModuleParams {
  code: string;
  sem: SemesterSlot;
  mod: ModuleInfo | undefined;
  exemptionsSet: Set<string>;
  codeOccurrences: Map<string, string[]>;
  priorModules: Set<string>;
  currentAndPrior: Set<string>;
  symmetricPreclusions: Map<string, Set<string>>;
}

export function validateSingleModule({
  code,
  sem,
  mod,
  exemptionsSet,
  codeOccurrences,
  priorModules,
  currentAndPrior,
  symmetricPreclusions,
}: ValidateModuleParams): ModuleValidation {
  const modIssues: ValidationIssue[] = [];

  const occs = codeOccurrences.get(code) ?? [];
  if (exemptionsSet.has(code)) {
    modIssues.push({
      id: `dup-exempt:${sem.id}:${code}`,
      severity: 'error',
      category: 'duplicate',
      moduleCode: code,
      semesterId: sem.id,
      title: `${code} is already exempted`,
      detail: `${code} is listed under Exemptions / Prior Credits and planned in ${sem.id}.`,
    });
  } else if (occs.length > 1) {
    modIssues.push({
      id: `dup:${sem.id}:${code}`,
      severity: 'error',
      category: 'duplicate',
      moduleCode: code,
      semesterId: sem.id,
      title: `Duplicate module: ${code}`,
      detail: `${code} appears in multiple semesters (${occs.join(', ')}).`,
    });
  }

  const prereqSatisfied = mod ? evaluatePrereqTree(mod.prereqTree, priorModules) : true;
  const missingPrereqSummary = mod ? describeMissingPrereqs(mod.prereqTree, priorModules) : '';
  if (!prereqSatisfied) {
    modIssues.push({
      id: `prereq:${sem.id}:${code}`,
      severity: 'error',
      category: 'prereq',
      moduleCode: code,
      semesterId: sem.id,
      title: `Missing prerequisite for ${code}`,
      detail: `Requires ${missingPrereqSummary} before ${sem.id}.`,
    });
  }

  const coreqCheck = mod
    ? checkCorequisites(mod, currentAndPrior)
    : { satisfied: true, missing: [], requiredSummary: 'None' };
  if (!coreqCheck.satisfied) {
    modIssues.push({
      id: `coreq:${sem.id}:${code}`,
      severity: 'warn',
      category: 'coreq',
      moduleCode: code,
      semesterId: sem.id,
      title: `Corequisite note for ${code}`,
      detail: `${code} expects ${coreqCheck.missing.join(', ')} in the same or earlier semester.`,
    });
  }

  const preclusionConflicts = Array.from(symmetricPreclusions.get(code) ?? []).sort();
  if (preclusionConflicts.length > 0) {
    modIssues.push({
      id: `preclusion:${sem.id}:${code}`,
      severity: 'error',
      category: 'preclusion',
      moduleCode: code,
      semesterId: sem.id,
      title: `Preclusion conflict: ${code}`,
      detail: `${code} conflicts with precluded module(s): ${preclusionConflicts.join(', ')}.`,
    });
  }

  if (!sem.completed && mod && !isOfferedInSemester(mod, sem.semester)) {
    const offeredLabels = mod.semesterData.map((s) => formatSemesterName(s.semester));
    modIssues.push({
      id: `offering:${sem.id}:${code}`,
      severity: 'warn',
      category: 'offering',
      moduleCode: code,
      semesterId: sem.id,
      title: `Offering mismatch: ${code} in ${sem.id}`,
      detail: `${code} is typically offered in ${offeredLabels.join(' & ')}, not ${formatSemesterName(sem.semester)}.`,
    });
  }

  const { status, label } = pickStatusLabel(modIssues);
  return {
    moduleCode: code,
    semesterId: sem.id,
    status,
    statusLabel: label,
    issues: modIssues,
    prereqSatisfied,
    missingPrereqSummary,
    coreqSatisfied: coreqCheck.satisfied,
    missingCoreqs: coreqCheck.missing,
    preclusionConflicts,
  };
}

export function buildSymmetricPreclusions(
  codes: Set<string>,
  resolveMod: (code: string) => ModuleInfo | undefined,
  findConflicts: (mod: ModuleInfo, others: Iterable<string>) => string[],
): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const code of codes) {
    const mod = resolveMod(code);
    if (!mod) continue;
    for (const other of findConflicts(mod, codes)) {
      if (!map.has(code)) map.set(code, new Set());
      if (!map.has(other)) map.set(other, new Set());
      map.get(code)!.add(other);
      map.get(other)!.add(code);
    }
  }
  return map;
}
