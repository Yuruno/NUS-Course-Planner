import { describe, expect, it } from 'vitest';
import { getCatalogKey } from './acadYear';
import { createStarterPlan } from './templates';
import type { ModuleInfo } from './types';
import { validatePlan } from './validator';

describe('validatePlan', () => {
  it('validates the default starter plan with zero errors', () => {
    const plan = createStarterPlan();
    const result = validatePlan(plan);

    expect(result.errorCount).toBe(0);
    expect(result.totalMcs).toBe(68); // 4 exempted + 64 planned
    expect(result.moduleResults['Y1S2-CS2040S'].status).toBe('ok');
  });

  it('flags missing prerequisite when module is placed in same or earlier semester as prereq', () => {
    const plan = createStarterPlan();
    // Move CS2040S into Y1S1 alongside CS1101S (same semester is not enough!)
    plan.semesters[0].moduleCodes.push('CS2040S');
    plan.semesters[1].moduleCodes = plan.semesters[1].moduleCodes.filter((c) => c !== 'CS2040S');

    const result = validatePlan(plan);
    const modRes = result.moduleResults['Y1S1-CS2040S'];
    expect(modRes.status).toBe('error');
    expect(modRes.statusLabel).toBe('Prereq');
    expect(modRes.prereqSatisfied).toBe(false);
  });

  it('flags symmetric preclusion conflict across semesters', () => {
    const plan = createStarterPlan();
    plan.semesters[2].moduleCodes.push('CS2040');

    const result = validatePlan(plan);
    expect(result.moduleResults['Y1S2-CS2040S'].status).toBe('error');
    expect(result.moduleResults['Y1S2-CS2040S'].statusLabel).toBe('Preclusion');
    expect(result.moduleResults['Y2S1-CS2040'].status).toBe('error');
    expect(result.moduleResults['Y2S1-CS2040'].statusLabel).toBe('Preclusion');
  });

  it('flags semester offering mismatch when Sem 1-only module is placed in Sem 2', () => {
    const plan = createStarterPlan();
    plan.semesters[0].moduleCodes = plan.semesters[0].moduleCodes.filter((c) => c !== 'CS1101S');
    plan.semesters[1].moduleCodes.push('CS1101S');

    const result = validatePlan(plan);
    expect(result.moduleResults['Y1S2-CS1101S'].status).toBe('warn');
    expect(result.moduleResults['Y1S2-CS1101S'].statusLabel).toBe('Offering?');
  });

  it('resolves module metadata per semester academic year and uses cohort template revision', () => {
    const plan = createStarterPlan('2025/2026', '2023/2024');
    // Place CS9999 in Y1S1 (AY 2023/2024) where it was offered in Sem 1,
    // even though in AY 2025/2026 it is only offered in Sem 2.
    plan.semesters[0].moduleCodes.push('CS9999');

    const catalog: Record<string, ModuleInfo> = {
      [getCatalogKey('2023/2024', 'CS9999')]: {
        moduleCode: 'CS9999',
        title: 'Legacy Course',
        moduleCredit: '4',
        semesterData: [{ semester: 1 }],
      },
      [getCatalogKey('2025/2026', 'CS9999')]: {
        moduleCode: 'CS9999',
        title: 'Updated Course',
        moduleCredit: '4',
        semesterData: [{ semester: 2 }],
      },
    };

    const result = validatePlan(plan, catalog);
    expect(result.moduleResults['Y1S1-CS9999'].status).toBe('ok');
    // Cohort 2023/2024 resolves to the 2021/2022 CS template revision (32 MC foundation)
    expect(result.requirementProgress.find((b) => b.bucketId === 'cs-foundation')?.targetMcs).toBe(32);
  });

  it('skips offering, exam-clash, and MC-load warnings for completed semesters while keeping prereq & requirement credit', () => {
    const plan = createStarterPlan('2025/2026', '2025/2026');
    // Y1S1 only has CS1101S and CS1231S (8 MCs -> would normally trigger underload warning)
    // and both share an exam slot, plus CS1101S is moved to Sem 2 only in catalog.
    plan.semesters[0].moduleCodes = ['CS1101S', 'CS1231S'];
    plan.semesters[0].completed = true;

    const catalog: Record<string, ModuleInfo> = {
      [getCatalogKey('2025/2026', 'CS1101S')]: {
        moduleCode: 'CS1101S',
        title: 'Programming Methodology',
        moduleCredit: '4',
        semesterData: [{ semester: 2, examDate: '2025-11-25T05:00:00.000Z', examDuration: 120 }],
      },
      [getCatalogKey('2025/2026', 'CS1231S')]: {
        moduleCode: 'CS1231S',
        title: 'Discrete Structures',
        moduleCredit: '4',
        semesterData: [{ semester: 1, examDate: '2025-11-25T05:00:00.000Z', examDuration: 120 }],
      },
    };

    const result = validatePlan(plan, catalog);
    expect(result.moduleResults['Y1S1-CS1101S'].status).toBe('ok');
    expect(result.semesterResults['Y1S1'].issues).toHaveLength(0);
    expect(result.semesterResults['Y1S1'].mcLoadWarning).toBeUndefined();
    // Subsequent semester still sees CS1101S & CS1231S as satisfied prerequisites
    expect(result.moduleResults['Y1S2-CS2040S'].prereqSatisfied).toBe(true);
    expect(result.moduleResults['Y1S2-CS2030S'].prereqSatisfied).toBe(true);
  });

  it('does not attach exam clashes to unrelated modules with prefix-matching codes', () => {
    const plan = createStarterPlan('2025/2026', '2025/2026');
    plan.semesters[0].moduleCodes = ['CS2040', 'CS2040S', 'MA1521'];

    const catalog: Record<string, ModuleInfo> = {
      [getCatalogKey('2025/2026', 'CS2040')]: {
        moduleCode: 'CS2040',
        title: 'DSA',
        moduleCredit: '4',
        semesterData: [{ semester: 1, examDate: '2025-11-26T05:00:00.000Z', examDuration: 120 }],
      },
      [getCatalogKey('2025/2026', 'CS2040S')]: {
        moduleCode: 'CS2040S',
        title: 'DSA (S)',
        moduleCredit: '4',
        semesterData: [{ semester: 1, examDate: '2025-11-25T05:00:00.000Z', examDuration: 120 }],
      },
      [getCatalogKey('2025/2026', 'MA1521')]: {
        moduleCode: 'MA1521',
        title: 'Calculus',
        moduleCredit: '4',
        semesterData: [{ semester: 1, examDate: '2025-11-25T05:30:00.000Z', examDuration: 120 }],
      },
    };

    const result = validatePlan(plan, catalog);
    expect(result.moduleResults['Y1S1-CS2040S'].issues.some((i) => i.category === 'exam-clash')).toBe(true);
    expect(result.moduleResults['Y1S1-MA1521'].issues.some((i) => i.category === 'exam-clash')).toBe(true);
    expect(result.moduleResults['Y1S1-CS2040'].issues.some((i) => i.category === 'exam-clash')).toBe(false);
  });

  it('does not double-count totalMcs for duplicated or exempted+planned modules', () => {
    const plan = createStarterPlan('2025/2026', '2025/2026');
    const baselineMcs = validatePlan(plan).totalMcs;

    // Add exempted module MA1301 into Y1S1 and duplicate CS1101S into Y1S2
    plan.semesters[0].moduleCodes.push('MA1301');
    plan.semesters[1].moduleCodes.push('CS1101S');

    const result = validatePlan(plan);
    expect(result.totalMcs).toBe(baselineMcs);
    expect(result.moduleResults['Y1S1-MA1301'].statusLabel).toBe('Duplicate');
    expect(result.moduleResults['Y1S2-CS1101S'].statusLabel).toBe('Duplicate');
  });
});
