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
  savePlanToStorage,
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

  it('adds new years and special terms in chronological order', () => {
    let plan = createStarterPlan();
    plan = addSpecialTerm(plan, 1, 3);
    expect(plan.semesters.map((s) => s.id).slice(0, 3)).toEqual(['Y1S1', 'Y1S2', 'Y1ST1']);

    plan = addNextYear(plan);
    expect(plan.semesters.some((s) => s.id === 'Y5S1')).toBe(true);
    expect(plan.semesters.some((s) => s.id === 'Y5S2')).toBe(true);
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
    expect(loaded.semesters.find((s) => s.id === 'Y3S1')?.moduleCodes).toContain('CS3244');

    expect(() => parseStudyPlanJson('{"bad":true}')).toThrow();
  });
});
