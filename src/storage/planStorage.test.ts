import { describe, expect, it } from 'vitest';
import { createStarterPlan } from '../domain/templates';
import {
  PLAN_STORAGE_KEY,
  addModuleToSemester,
  addNextYear,
  addSpecialTerm,
  loadPlanFromStorage,
  moveModuleBetweenSemesters,
  parseStudyPlanJson,
  removeModuleFromSemester,
  removeSpecialTerm,
  resetSemester,
  resetYear,
  savePlanToStorage,
  toggleSemesterCompleted,
} from './planStorage';

describe('plan mutations', () => {
  it('adds, moves, and removes modules cleanly', () => {
    let plan = createStarterPlan();
    plan = addModuleToSemester(plan, 'Y2S2', 'CS3244');
    expect(plan.semesters.find((s) => s.id === 'Y2S2')?.moduleCodes).toContain('CS3244');

    plan = moveModuleBetweenSemesters(plan, 'Y2S2', 'Y3S1', 'CS3244');
    expect(plan.semesters.find((s) => s.id === 'Y2S2')?.moduleCodes).not.toContain('CS3244');
    expect(plan.semesters.find((s) => s.id === 'Y3S1')?.moduleCodes).toContain('CS3244');

    plan = removeModuleFromSemester(plan, 'Y3S1', 'CS3244');
    expect(plan.semesters.find((s) => s.id === 'Y3S1')?.moduleCodes).not.toContain('CS3244');
  });

  it('reorders modules within a semester and moves to target index across semesters', () => {
    let plan = createStarterPlan();
    plan = addModuleToSemester(plan, 'Y1S1', 'CS3244');
    const y1s1Before = plan.semesters.find((s) => s.id === 'Y1S1')!.moduleCodes;
    expect(y1s1Before[y1s1Before.length - 1]).toBe('CS3244');

    // Move CS3244 to index 0 within Y1S1
    plan = moveModuleBetweenSemesters(plan, 'Y1S1', 'Y1S1', 'CS3244', 0);
    expect(plan.semesters.find((s) => s.id === 'Y1S1')!.moduleCodes[0]).toBe('CS3244');

    // Move first item downwards to index 2
    plan = moveModuleBetweenSemesters(plan, 'Y1S1', 'Y1S1', 'CS3244', 2);
    expect(plan.semesters.find((s) => s.id === 'Y1S1')!.moduleCodes[1]).toBe('CS3244');

    // Move CS3244 across semesters into Y1S2 at index 0
    plan = moveModuleBetweenSemesters(plan, 'Y1S1', 'Y1S2', 'CS3244', 0);
    expect(plan.semesters.find((s) => s.id === 'Y1S1')!.moduleCodes).not.toContain('CS3244');
    expect(plan.semesters.find((s) => s.id === 'Y1S2')!.moduleCodes[0]).toBe('CS3244');
  });

  it('adds new years and special terms in chronological order', () => {
    let plan = createStarterPlan();
    plan = addSpecialTerm(plan, 1, 3);
    expect(plan.semesters.map((s) => s.id).slice(0, 3)).toEqual(['Y1S1', 'Y1S2', 'Y1ST1']);

    plan = addNextYear(plan);
    expect(plan.semesters.some((s) => s.id === 'Y5S1')).toBe(true);
    expect(plan.semesters.some((s) => s.id === 'Y5S2')).toBe(true);

    plan = toggleSemesterCompleted(plan, 'Y1S1');
    plan = resetSemester(plan, 'Y1S1');
    expect(plan.semesters.find((s) => s.id === 'Y1S1')?.moduleCodes).toEqual([]);
    expect(plan.semesters.find((s) => s.id === 'Y1S1')?.completed).toBeUndefined();
    expect(plan.semesters.find((s) => s.id === 'Y1S2')?.moduleCodes.length).toBeGreaterThan(0);

    plan = resetYear(plan, 2);
    expect(plan.semesters.filter((s) => s.year === 2)).toHaveLength(2);
    expect(plan.semesters.find((s) => s.id === 'Y2S1')?.moduleCodes).toEqual([]);
    expect(plan.semesters.find((s) => s.id === 'Y2S2')?.moduleCodes).toEqual([]);

    // Special terms can be deleted, while regular semesters are protected
    plan = removeSpecialTerm(plan, 'Y1ST1');
    expect(plan.semesters.some((s) => s.id === 'Y1ST1')).toBe(false);
    plan = removeSpecialTerm(plan, 'Y1S1');
    expect(plan.semesters.some((s) => s.id === 'Y1S1')).toBe(true);
  });
});

describe('plan storage and JSON import/export', () => {
  it('round-trips plan through storage and rejects invalid JSON', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };

    const plan = addModuleToSemester(createStarterPlan(), 'Y3S1', 'CS3244');
    savePlanToStorage(plan, storage);
    expect(store.has(PLAN_STORAGE_KEY)).toBe(true);

    const loaded = loadPlanFromStorage(storage);
    expect(loaded.version).toBe(2);
    expect(loaded.semesters.find((s) => s.id === 'Y3S1')?.moduleCodes).toContain('CS3244');

    expect(() => parseStudyPlanJson('{"bad":true}')).toThrow();
  });

  it('migrates v1 study plan JSON to v2 by defaulting cohortYear from acadYear', () => {
    const legacyV1 = JSON.stringify({
      version: 1,
      acadYear: '2024/2025',
      programmeId: 'cs-honours',
      exemptions: ['MA1301'],
      semesters: [
        { id: 'Y1S1', year: 1, semester: 1, label: 'Year 1 · Semester 1', moduleCodes: ['CS1101S'] },
      ],
      customModules: {},
    });

    const migrated = parseStudyPlanJson(legacyV1);
    expect(migrated.version).toBe(2);
    expect(migrated.acadYear).toBe('2024/2025');
    expect(migrated.cohortYear).toBe('2024/2025');
  });

  it('toggles semester completed state and preserves it through JSON serialization', () => {
    let plan = createStarterPlan();
    plan = toggleSemesterCompleted(plan, 'Y1S1');
    expect(plan.semesters.find((s) => s.id === 'Y1S1')?.completed).toBe(true);

    const parsed = parseStudyPlanJson(JSON.stringify(plan));
    expect(parsed.semesters.find((s) => s.id === 'Y1S1')?.completed).toBe(true);

    const toggledBack = toggleSemesterCompleted(parsed, 'Y1S1');
    expect(toggledBack.semesters.find((s) => s.id === 'Y1S1')?.completed).toBeUndefined();
  });

  it('sanitizes malformed semesters, duplicates, customBuckets, and customModules on import', () => {
    const malformed = JSON.stringify({
      semesters: [
        null,
        {
          id: 'Y1S1',
          year: 'bad',
          semester: 99,
          moduleCodes: ['cs1101s', 'CS1101S', '  '],
        },
        {
          id: 'Y1S1',
          year: 1,
          semester: 1,
          moduleCodes: ['CS1231S'],
        },
      ],
      exemptions: ['ma1301', 'MA1301'],
      customBuckets: [null, { id: 'b1', name: 'Core', targetMcs: -5, patterns: null }],
      customModules: {
        ex3001: { moduleCode: 'ex3001', title: 'Exchange' },
      },
      settings: { minRegularMcs: 'oops', maxRegularMcs: 22 },
    });

    const parsed = parseStudyPlanJson(malformed);
    expect(parsed.semesters).toHaveLength(1);
    expect(parsed.semesters[0]).toMatchObject({
      id: 'Y1S1',
      year: 1,
      semester: 1,
      moduleCodes: ['CS1101S'],
    });
    expect(parsed.exemptions).toEqual(['MA1301']);
    expect(parsed.customBuckets).toEqual([
      { id: 'b1', name: 'Core', targetMcs: 0, patterns: [] },
    ]);
    expect(parsed.customModules.EX3001).toMatchObject({
      moduleCode: 'EX3001',
      title: 'Exchange',
      moduleCredit: '4',
      semesterData: [],
      isCustom: true,
    });
    expect(parsed.settings.minRegularMcs).toBe(18);
    expect(parsed.settings.maxRegularMcs).toBe(22);
  });

  it('does not delete a module when moving to a non-existent semester and prunes orphaned custom modules on remove', () => {
    let plan = createStarterPlan();
    plan = {
      ...plan,
      customModules: {
        EX3001: {
          moduleCode: 'EX3001',
          title: 'Exchange',
          moduleCredit: '4',
          semesterData: [],
          isCustom: true,
        },
      },
    };
    plan = addModuleToSemester(plan, 'Y1S1', 'EX3001');

    // Invalid target semester leaves plan unchanged
    const unchanged = moveModuleBetweenSemesters(plan, 'Y1S1', 'NON_EXISTENT', 'EX3001');
    expect(unchanged.semesters.find((s) => s.id === 'Y1S1')?.moduleCodes).toContain('EX3001');

    // Moving to a valid semester preserves custom module definition
    const moved = moveModuleBetweenSemesters(plan, 'Y1S1', 'Y1S2', 'EX3001');
    expect(moved.semesters.find((s) => s.id === 'Y1S2')?.moduleCodes).toContain('EX3001');
    expect(moved.customModules.EX3001).toBeDefined();

    // Removing the last reference prunes the orphaned custom module
    const removed = removeModuleFromSemester(moved, 'Y1S2', 'EX3001');
    expect(removed.customModules.EX3001).toBeUndefined();
  });
});
