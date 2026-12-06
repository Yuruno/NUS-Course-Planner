import { describe, expect, it } from 'vitest';
import { createStarterPlan } from '../domain/templates';
import {
  TOUCH_MOVE_CANCEL_PX,
  computeCardInsertIndex,
  exceededMoveThreshold,
} from './dragDropUtils';

describe('dragDropUtils', () => {
  it('detects movement beyond the long-press cancellation threshold', () => {
    expect(exceededMoveThreshold(100, 100, 105, 105, TOUCH_MOVE_CANCEL_PX)).toBe(false);
    expect(exceededMoveThreshold(100, 100, 100, 110, TOUCH_MOVE_CANCEL_PX)).toBe(false);
    expect(exceededMoveThreshold(100, 100, 100, 111, TOUCH_MOVE_CANCEL_PX)).toBe(true);
    expect(exceededMoveThreshold(100, 100, 108, 108, TOUCH_MOVE_CANCEL_PX)).toBe(true);
  });

  it('computes before/after insertion indices for a module card', () => {
    const plan = createStarterPlan();
    const y1s1 = plan.semesters.find((s) => s.id === 'Y1S1')!;
    const firstCode = y1s1.moduleCodes[0];
    const secondCode = y1s1.moduleCodes[1];

    expect(computeCardInsertIndex(plan.semesters, 'Y1S1', firstCode, 'before')).toBe(0);
    expect(computeCardInsertIndex(plan.semesters, 'Y1S1', firstCode, 'after')).toBe(1);
    expect(computeCardInsertIndex(plan.semesters, 'Y1S1', secondCode, 'before')).toBe(1);
    expect(computeCardInsertIndex(plan.semesters, 'Y1S1', secondCode, 'after')).toBe(2);
    expect(computeCardInsertIndex(plan.semesters, 'Y1S1', 'UNKNOWN', 'before')).toBeNull();
  });
});
