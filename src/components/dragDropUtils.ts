import type { SemesterSlot } from '../domain/types';

export const LONG_PRESS_DELAY_MS = 350;
export const TOUCH_MOVE_CANCEL_PX = 10;

export interface DraggedModuleState {
  fromSemesterId: string;
  code: string;
}

export interface DropTargetState {
  semesterId: string;
  insertIndex: number | null;
  indicatorKey?: string;
  indicatorPos?: 'before' | 'after';
}

export function exceededMoveThreshold(
  startX: number,
  startY: number,
  currentX: number,
  currentY: number,
  threshold: number = TOUCH_MOVE_CANCEL_PX,
): boolean {
  return Math.hypot(currentX - startX, currentY - startY) > threshold;
}

export function computeCardInsertIndex(
  semesters: SemesterSlot[],
  semId: string,
  targetCode: string,
  position: 'before' | 'after',
): number | null {
  const sem = semesters.find((s) => s.id === semId);
  const targetIdx = sem ? sem.moduleCodes.indexOf(targetCode) : -1;
  if (targetIdx === -1) return null;
  return position === 'before' ? targetIdx : targetIdx + 1;
}

export function resolveDropTargetFromElement(
  el: Element | null,
  clientY: number,
  semesters: SemesterSlot[],
): DropTargetState | null {
  if (!el) return null;

  const cardEl = el.closest('[data-module-card]');
  if (cardEl) {
    const semId = cardEl.getAttribute('data-sem-id');
    const targetCode = cardEl.getAttribute('data-module-card');
    if (semId && targetCode) {
      const rect = cardEl.getBoundingClientRect();
      const position: 'before' | 'after' =
        clientY - rect.top < rect.height / 2 ? 'before' : 'after';
      const insertIndex = computeCardInsertIndex(semesters, semId, targetCode, position);
      return {
        semesterId: semId,
        insertIndex,
        indicatorKey: `${semId}-${targetCode}`,
        indicatorPos: position,
      };
    }
  }

  const semEl = el.closest('[data-semester-id]');
  if (semEl) {
    const semId = semEl.getAttribute('data-semester-id');
    if (semId) {
      return {
        semesterId: semId,
        insertIndex: null,
      };
    }
  }

  return null;
}
