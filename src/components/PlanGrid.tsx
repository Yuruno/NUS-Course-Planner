import { useEffect, useRef, useState, type DragEvent, type TouchEvent } from 'react';
import { getCatalogKey, getStudyYearAcadYear, resolveSemesterAcadYear } from '../domain/acadYear';
import { parseModuleCredits } from '../domain/scheduleChecks';
import type { ModuleInfo, ModuleListItem, PlanValidationResult, SemesterSlot } from '../domain/types';
import {
  LONG_PRESS_DELAY_MS,
  computeCardInsertIndex,
  exceededMoveThreshold,
  resolveDropTargetFromElement,
  type DraggedModuleState,
  type DropTargetState,
} from './dragDropUtils';
import { ResetIcon } from './ResetIcon';
import { SemesterCard } from './SemesterCard';

interface TouchDragState {
  fromSemesterId: string;
  code: string;
  x: number;
  y: number;
  width: number;
}

interface PendingTouchPress {
  timerId: number;
  fromSemesterId: string;
  code: string;
  startX: number;
  startY: number;
  width: number;
}

interface PlanGridProps {
  semesters: SemesterSlot[];
  cohortYear: string;
  acadYear: string;
  catalog: Record<string, ModuleInfo>;
  failedCatalogKeys: Record<string, boolean>;
  customModules: Record<string, ModuleInfo>;
  moduleListsByYear: Record<string, ModuleListItem[]>;
  fallbackModuleList: ModuleListItem[];
  validation: PlanValidationResult;
  issuesOnly: boolean;
  selectedKey: string | null;
  hiddenYears: Record<number, boolean>;
  hiddenSemesters: Record<string, boolean>;
  onToggleYear: (year: number) => void;
  onToggleSemester: (semId: string) => void;
  onToggleCompleted: (semId: string) => void;
  onResetSemester: (semId: string) => void;
  onRemoveSpecialTerm: (semId: string) => void;
  onResetYear: (year: number) => void;
  onToggleModule: (key: string) => void;
  onMoveModule: (fromSemId: string, toSemId: string, code: string, targetIndex?: number) => void;
  onRemoveModule: (semId: string, code: string) => void;
  onAddModule: (semId: string, code: string) => void;
  onOpenCustomModule: (semId: string) => void;
  onAddSpecialTerm: (year: number, sem: 3 | 4) => void;
  onAddYear: () => void;
}

const isMobileViewport = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 1020px)').matches;

export function PlanGrid({
  semesters,
  cohortYear,
  acadYear,
  catalog,
  failedCatalogKeys,
  customModules,
  moduleListsByYear,
  fallbackModuleList,
  validation,
  issuesOnly,
  selectedKey,
  hiddenYears,
  hiddenSemesters,
  onToggleYear,
  onToggleSemester,
  onToggleCompleted,
  onResetSemester,
  onRemoveSpecialTerm,
  onResetYear,
  onToggleModule,
  onMoveModule,
  onRemoveModule,
  onAddModule,
  onOpenCustomModule,
  onAddSpecialTerm,
  onAddYear,
}: PlanGridProps) {
  const [draggedCard, setDraggedCard] = useState<DraggedModuleState | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState | null>(null);
  const [touchDrag, setTouchDrag] = useState<TouchDragState | null>(null);

  const pendingTouchRef = useRef<PendingTouchPress | null>(null);
  const touchDragRef = useRef<TouchDragState | null>(null);
  const dropTargetRef = useRef<DropTargetState | null>(null);
  const semestersRef = useRef(semesters);
  const onMoveModuleRef = useRef(onMoveModule);
  const suppressClickUntilRef = useRef(0);

  touchDragRef.current = touchDrag;
  dropTargetRef.current = dropTarget;
  semestersRef.current = semesters;
  onMoveModuleRef.current = onMoveModule;

  const isTouchDragging = touchDrag !== null;

  useEffect(() => {
    return () => {
      if (pendingTouchRef.current) {
        window.clearTimeout(pendingTouchRef.current.timerId);
        pendingTouchRef.current = null;
      }
    };
  }, []);

  const finishTouchDragRef = useRef<(commit: boolean) => void>(() => {});
  finishTouchDragRef.current = (commit: boolean) => {
    const activeDrag = touchDragRef.current;
    if (!activeDrag) return;
    const activeDrop = dropTargetRef.current;
    if (commit && activeDrop) {
      onMoveModuleRef.current(
        activeDrag.fromSemesterId,
        activeDrop.semesterId,
        activeDrag.code,
        activeDrop.insertIndex ?? undefined,
      );
    }
    suppressClickUntilRef.current = Date.now() + 450;
    touchDragRef.current = null;
    dropTargetRef.current = null;
    setTouchDrag(null);
    setDraggedCard(null);
    setDropTarget(null);
  };

  useEffect(() => {
    if (!isTouchDragging) return;

    const handleWindowTouchMove = (e: globalThis.TouchEvent) => {
      if (e.touches.length === 0) return;
      e.preventDefault();
      const touch = e.touches[0];

      setTouchDrag((prev) =>
        prev ? { ...prev, x: touch.clientX, y: touch.clientY } : null,
      );

      if (touch.clientY < 72) {
        window.scrollBy(0, -10);
      } else if (touch.clientY > window.innerHeight - 72) {
        window.scrollBy(0, 10);
      }

      const el = document.elementFromPoint(touch.clientX, touch.clientY);
      const nextDrop = resolveDropTargetFromElement(
        el,
        touch.clientY,
        semestersRef.current,
      );
      dropTargetRef.current = nextDrop;
      setDropTarget((prev) => {
        if (
          prev?.semesterId === nextDrop?.semesterId &&
          prev?.insertIndex === nextDrop?.insertIndex &&
          prev?.indicatorKey === nextDrop?.indicatorKey &&
          prev?.indicatorPos === nextDrop?.indicatorPos
        ) {
          return prev;
        }
        return nextDrop;
      });
    };

    const handleWindowTouchEnd = () => finishTouchDragRef.current(true);
    const handleWindowTouchCancel = () => finishTouchDragRef.current(false);
    const handleContextMenu = (e: Event) => e.preventDefault();

    window.addEventListener('touchmove', handleWindowTouchMove, { passive: false });
    window.addEventListener('touchend', handleWindowTouchEnd);
    window.addEventListener('touchcancel', handleWindowTouchCancel);
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('touchmove', handleWindowTouchMove);
      window.removeEventListener('touchend', handleWindowTouchEnd);
      window.removeEventListener('touchcancel', handleWindowTouchCancel);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [isTouchDragging]);

  const years = Array.from(new Set(semesters.map((s) => s.year))).sort((a, b) => a - b);

  const handleTouchStartCard = (
    e: TouchEvent<HTMLDivElement>,
    semId: string,
    code: string,
  ) => {
    if (pendingTouchRef.current) {
      window.clearTimeout(pendingTouchRef.current.timerId);
      pendingTouchRef.current = null;
    }
    if (e.touches.length !== 1) return;

    const touch = e.touches[0];
    const startX = touch.clientX;
    const startY = touch.clientY;
    const width = e.currentTarget.getBoundingClientRect().width;

    const timerId = window.setTimeout(() => {
      pendingTouchRef.current = null;
      suppressClickUntilRef.current = Date.now() + 1000;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(15);
      }
      const nextDrag: TouchDragState = {
        fromSemesterId: semId,
        code,
        x: startX,
        y: startY,
        width,
      };
      touchDragRef.current = nextDrag;
      setDraggedCard({ fromSemesterId: semId, code });
      setTouchDrag(nextDrag);

      const el = document.elementFromPoint(startX, startY);
      const initialDrop = resolveDropTargetFromElement(el, startY, semestersRef.current);
      dropTargetRef.current = initialDrop;
      setDropTarget(initialDrop);
    }, LONG_PRESS_DELAY_MS);

    pendingTouchRef.current = {
      timerId,
      fromSemesterId: semId,
      code,
      startX,
      startY,
      width,
    };
  };

  const handleTouchMoveCard = (e: TouchEvent<HTMLDivElement>) => {
    const pending = pendingTouchRef.current;
    if (!pending || e.touches.length !== 1) return;
    const touch = e.touches[0];
    if (exceededMoveThreshold(pending.startX, pending.startY, touch.clientX, touch.clientY)) {
      window.clearTimeout(pending.timerId);
      pendingTouchRef.current = null;
    }
  };

  const handleTouchEndCard = () => {
    if (pendingTouchRef.current) {
      window.clearTimeout(pendingTouchRef.current.timerId);
      pendingTouchRef.current = null;
    }
    if (touchDragRef.current) {
      finishTouchDragRef.current(true);
    }
  };

  const handleDragStartCard = (e: DragEvent<HTMLDivElement>, semId: string, code: string) => {
    setDraggedCard({ fromSemesterId: semId, code });
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData(
        'application/json',
        JSON.stringify({ fromSemesterId: semId, code }),
      );
      e.dataTransfer.setData('text/plain', code);
    } catch {
      // ignore dataTransfer errors in constrained environments
    }
  };

  const handleDragEndCard = () => {
    setDraggedCard(null);
    setDropTarget(null);
  };

  const handleDragOverCard = (
    e: DragEvent<HTMLDivElement>,
    semId: string,
    targetCode: string,
    position: 'before' | 'after',
  ) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    const insertIndex = computeCardInsertIndex(semesters, semId, targetCode, position);
    const indicatorKey = `${semId}-${targetCode}`;

    setDropTarget((prev) =>
      prev &&
      prev.semesterId === semId &&
      prev.insertIndex === insertIndex &&
      prev.indicatorKey === indicatorKey &&
      prev.indicatorPos === position
        ? prev
        : { semesterId: semId, insertIndex, indicatorKey, indicatorPos: position },
    );
  };

  const handleDragOverSemester = (e: DragEvent<HTMLDivElement>, semId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget((prev) =>
      prev && prev.semesterId === semId && prev.insertIndex === null
        ? prev
        : { semesterId: semId, insertIndex: null },
    );
  };

  const handleDropOnSemester = (e: DragEvent<HTMLDivElement>, toSemId: string) => {
    e.preventDefault();
    e.stopPropagation();

    let payload = draggedCard;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData('application/json');
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<DraggedModuleState>;
          if (parsed.fromSemesterId && parsed.code) {
            payload = { fromSemesterId: parsed.fromSemesterId, code: parsed.code };
          }
        }
      } catch {
        // ignore invalid payload
      }
    }

    if (payload) {
      const insertIndex =
        dropTarget?.semesterId === toSemId ? (dropTarget.insertIndex ?? undefined) : undefined;
      onMoveModule(payload.fromSemesterId, toSemId, payload.code, insertIndex);
    }

    setDraggedCard(null);
    setDropTarget(null);
  };

  return (
    <section
      className="plan-area"
      aria-label="Semester Plan"
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setDropTarget(null);
        }
      }}
    >
      {years.map((year) => {
        const yearSemesters = semesters.filter((s) => s.year === year);
        const yearMcs = yearSemesters.reduce(
          (sum, s) => sum + (validation.semesterResults[s.id]?.totalMcs ?? 0),
          0,
        );
        const isYearHidden = Boolean(hiddenYears[year]);
        const hasSt1 = yearSemesters.some((s) => s.semester === 3);
        const hasSt2 = yearSemesters.some((s) => s.semester === 4);
        const displayAcadYear = getStudyYearAcadYear(cohortYear, year);
        const yearAcadYear = resolveSemesterAcadYear(cohortYear, year, acadYear);
        const isCatalogClamped = displayAcadYear !== yearAcadYear;

        return (
          <div key={year} className={`year-block ${isYearHidden ? 'collapsed' : ''}`}>
            <div
              className="year-header"
              onClick={() => {
                if (!isMobileViewport()) onToggleYear(year);
              }}
            >
              <h2>
                Year {year}{' '}
                <span
                  className="year-ay"
                  title={
                    isCatalogClamped
                      ? `Using AY ${yearAcadYear} catalog (latest available)`
                      : undefined
                  }
                >
                  AY {displayAcadYear}
                </span>
              </h2>
              <div className="year-header-right">
                <span className="year-mcs">{yearMcs} MCs</span>
                {!isYearHidden && (
                  <button
                    type="button"
                    className="icon-danger-btn"
                    aria-label={`Reset Year ${year}`}
                    title={`Reset Year ${year} (clear all modules)`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onResetYear(year);
                    }}
                  >
                    <ResetIcon />
                  </button>
                )}
                <button
                  type="button"
                  className="collapse-arrow-btn"
                  aria-expanded={!isYearHidden}
                  aria-label={isYearHidden ? `Show Year ${year}` : `Hide Year ${year}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleYear(year);
                  }}
                >
                  <svg
                    className={`collapse-chevron ${isYearHidden ? 'collapsed' : ''}`}
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 6L8 10L12 6"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {!isYearHidden && (
              <div className="semesters-row">
                {yearSemesters.map((sem) => (
                  <SemesterCard
                    key={sem.id}
                    sem={sem}
                    semAcadYear={yearAcadYear}
                    catalog={catalog}
                    failedCatalogKeys={failedCatalogKeys}
                    customModules={customModules}
                    moduleList={moduleListsByYear[yearAcadYear] ?? fallbackModuleList}
                    validation={validation}
                    issuesOnly={issuesOnly}
                    selectedKey={selectedKey}
                    isHidden={Boolean(hiddenSemesters[sem.id])}
                    isMobileViewport={isMobileViewport}
                    draggedCard={draggedCard}
                    dropTarget={dropTarget}
                    onToggleSemester={onToggleSemester}
                    onToggleCompleted={onToggleCompleted}
                    onResetSemester={onResetSemester}
                    onRemoveSpecialTerm={onRemoveSpecialTerm}
                    onToggleModule={(key) => {
                      if (Date.now() < suppressClickUntilRef.current) return;
                      onToggleModule(key);
                    }}
                    onRemoveModule={onRemoveModule}
                    onAddModule={onAddModule}
                    onOpenCustomModule={onOpenCustomModule}
                    onDragStartCard={handleDragStartCard}
                    onDragEndCard={handleDragEndCard}
                    onDragOverCard={handleDragOverCard}
                    onDragOverSemester={handleDragOverSemester}
                    onDropOnSemester={handleDropOnSemester}
                    onTouchStartCard={handleTouchStartCard}
                    onTouchMoveCard={handleTouchMoveCard}
                    onTouchEndCard={handleTouchEndCard}
                  />
                ))}
                {(!hasSt1 || !hasSt2) && (
                  <button
                    type="button"
                    className="add-action-btn add-special-term-btn"
                    onClick={() => onAddSpecialTerm(year, !hasSt1 ? 3 : 4)}
                  >
                    + {!hasSt1 ? 'Add Special Term I' : 'Add Special Term II'}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      <button
        type="button"
        className="add-action-btn add-year-btn"
        onClick={onAddYear}
      >
        + Add Year
      </button>

      {touchDrag && (() => {
        const dragSem = semesters.find((s) => s.id === touchDrag.fromSemesterId);
        const dragAy = dragSem
          ? resolveSemesterAcadYear(cohortYear, dragSem.year, acadYear)
          : acadYear;
        const mod =
          customModules[touchDrag.code] ??
          catalog[getCatalogKey(dragAy, touchDrag.code)] ??
          catalog[touchDrag.code];
        const mcs = parseModuleCredits(mod);
        return (
          <div
            className="module-card touch-drag-ghost"
            aria-hidden="true"
            style={{
              width: `${Math.max(180, touchDrag.width)}px`,
              left: `${touchDrag.x}px`,
              top: `${touchDrag.y}px`,
            }}
          >
            <div className="module-card-top">
              <span className="module-code">{touchDrag.code}</span>
              <span className="module-mc">{mcs} MCs</span>
            </div>
            <div className="module-title">{mod?.title ?? touchDrag.code}</div>
          </div>
        );
      })()}
    </section>
  );
}
