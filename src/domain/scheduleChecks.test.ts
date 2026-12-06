import { describe, expect, it } from 'vitest';
import {
  checkSemesterMcLoad,
  computeWeeklyWorkloadHours,
  findExamClashesInSemester,
  isOfferedInSemester,
  parseModuleCredits,
} from './scheduleChecks';
import { DEFAULT_PLAN_SETTINGS } from './templates';
import type { ModuleInfo } from './types';

describe('parseModuleCredits and computeWeeklyWorkloadHours', () => {
  it('parses module credits and falls back to 4 for invalid values', () => {
    expect(parseModuleCredits({ moduleCredit: '4' })).toBe(4);
    expect(parseModuleCredits({ moduleCredit: '2.5' })).toBe(2.5);
    expect(parseModuleCredits({ moduleCredit: '0' })).toBe(0);
    expect(parseModuleCredits({ moduleCredit: 'abc' })).toBe(4);
  });

  it('sums array and string workload breakdowns', () => {
    expect(computeWeeklyWorkloadHours([3, 0, 1, 3, 3])).toBe(10);
    expect(computeWeeklyWorkloadHours('2-1-1-0-6')).toBe(10);
    expect(computeWeeklyWorkloadHours(undefined)).toBeNull();
  });
});

describe('isOfferedInSemester', () => {
  it('checks semesterData availability and skips warning for custom modules', () => {
    const sem1Only: ModuleInfo = {
      moduleCode: 'CS1101S',
      title: 'Programming Methodology',
      moduleCredit: '4',
      semesterData: [{ semester: 1 }],
    };

    expect(isOfferedInSemester(sem1Only, 1)).toBe(true);
    expect(isOfferedInSemester(sem1Only, 2)).toBe(false);
    expect(isOfferedInSemester({ ...sem1Only, isCustom: true }, 2)).toBe(true);
  });
});

describe('findExamClashesInSemester', () => {
  const modA: ModuleInfo = {
    moduleCode: 'CS2040S',
    title: 'DSA',
    moduleCredit: '4',
    semesterData: [
      { semester: 1, examDate: '2025-11-25T05:00:00.000Z', examDuration: 120 },
    ],
  };
  const modOverlap: ModuleInfo = {
    moduleCode: 'MA1521',
    title: 'Calculus',
    moduleCredit: '4',
    semesterData: [
      { semester: 1, examDate: '2025-11-25T06:00:00.000Z', examDuration: 120 },
    ],
  };
  const modBackToBack: ModuleInfo = {
    moduleCode: 'ST2334',
    title: 'Stats',
    moduleCredit: '4',
    semesterData: [
      { semester: 1, examDate: '2025-11-25T07:00:00.000Z', examDuration: 120 },
    ],
  };

  it('detects overlapping exams and allows back-to-back exams', () => {
    const clashes = findExamClashesInSemester('Y1S1', 1, [modA, modOverlap]);
    expect(clashes).toHaveLength(1);
    expect(clashes[0].relatedModuleCodes).toEqual(['CS2040S', 'MA1521']);
    expect(findExamClashesInSemester('Y1S1', 1, [modA, modBackToBack])).toHaveLength(0);
  });

  it('ignores duplicate module entries so a module never clashes with itself', () => {
    expect(findExamClashesInSemester('Y1S1', 1, [modA, modA])).toHaveLength(0);
  });
});

describe('checkSemesterMcLoad', () => {
  it('flags overload, heavy load, and underload for regular semesters', () => {
    const baseSlot = {
      id: 'Y1S1',
      year: 1,
      semester: 1 as const,
      label: 'Y1S1',
      moduleCodes: ['A', 'B', 'C'],
    };

    expect(checkSemesterMcLoad(baseSlot, 12, DEFAULT_PLAN_SETTINGS)).toContain('Underload');
    expect(checkSemesterMcLoad(baseSlot, 20, DEFAULT_PLAN_SETTINGS)).toBeUndefined();
    expect(checkSemesterMcLoad(baseSlot, 22, DEFAULT_PLAN_SETTINGS)).toContain('Heavy load');
    expect(checkSemesterMcLoad(baseSlot, 24, DEFAULT_PLAN_SETTINGS)).toContain('Overload');
  });

  it('does not flag underload on Special Terms or empty semesters', () => {
    expect(
      checkSemesterMcLoad(
        { id: 'Y1ST1', year: 1, semester: 3, label: 'ST1', moduleCodes: ['CP2106'] },
        4,
        DEFAULT_PLAN_SETTINGS,
      ),
    ).toBeUndefined();

    expect(
      checkSemesterMcLoad(
        { id: 'Y4S2', year: 4, semester: 2, label: 'Y4S2', moduleCodes: [] },
        0,
        DEFAULT_PLAN_SETTINGS,
      ),
    ).toBeUndefined();
  });
});
