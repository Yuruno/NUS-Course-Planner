import { describe, expect, it } from 'vitest';
import { createStarterPlan } from './templates';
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
});
