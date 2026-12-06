import { useEffect, useMemo, useRef, useState, type DragEvent, type TouchEvent } from 'react';
import { getCatalogKey } from '../domain/acadYear';
import type { ModuleInfo, ModuleListItem, PlanValidationResult, SemesterSlot } from '../domain/types';
import type { DraggedModuleState, DropTargetState } from './dragDropUtils';
import { ModuleCard } from './ModuleCard';
import { ResetIcon } from './ResetIcon';
import { TrashIcon } from './TrashIcon';

export type { DraggedModuleState, DropTargetState };

interface SemesterCardProps {
  sem: SemesterSlot;
  semAcadYear: string;
  catalog: Record<string, ModuleInfo>;
  failedCatalogKeys: Record<string, boolean>;
  customModules: Record<string, ModuleInfo>;
  moduleList: ModuleListItem[];
  validation: PlanValidationResult;
  issuesOnly: boolean;
  selectedKey: string | null;
  isHidden: boolean;
  isMobileViewport: () => boolean;
  draggedCard: DraggedModuleState | null;
  dropTarget: DropTargetState | null;
  onToggleSemester: (semId: string) => void;
  onToggleCompleted: (semId: string) => void;
  onResetSemester: (semId: string) => void;
  onRemoveSpecialTerm: (semId: string) => void;
  onToggleModule: (key: string) => void;
  onRemoveModule: (semId: string, code: string) => void;
  onAddModule: (semId: string, code: string) => void;
  onOpenCustomModule: (semId: string) => void;
  onDragStartCard: (e: DragEvent<HTMLDivElement>, semId: string, code: string) => void;
  onDragEndCard: () => void;
  onDragOverCard: (
    e: DragEvent<HTMLDivElement>,
    semId: string,
    code: string,
    position: 'before' | 'after',
  ) => void;
  onDragOverSemester: (e: DragEvent<HTMLDivElement>, semId: string) => void;
  onDropOnSemester: (e: DragEvent<HTMLDivElement>, semId: string) => void;
  onTouchStartCard: (e: TouchEvent<HTMLDivElement>, semId: string, code: string) => void;
  onTouchMoveCard: (e: TouchEvent<HTMLDivElement>) => void;
  onTouchEndCard: () => void;
}

export function SemesterCard({
  sem,
  semAcadYear,
  catalog,
  failedCatalogKeys,
  customModules,
  moduleList,
  validation,
  issuesOnly,
  selectedKey,
  isHidden,
  isMobileViewport,
  draggedCard,
  dropTarget,
  onToggleSemester,
  onToggleCompleted,
  onResetSemester,
  onRemoveSpecialTerm,
  onToggleModule,
  onRemoveModule,
  onAddModule,
  onOpenCustomModule,
  onDragStartCard,
  onDragEndCard,
  onDragOverCard,
  onDragOverSemester,
  onDropOnSemester,
  onTouchStartCard,
  onTouchMoveCard,
  onTouchEndCard,
}: SemesterCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [addQuery, setAddQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isAdding) {
      inputRef.current?.focus();
    }
  }, [isAdding]);

  const searchResults = useMemo(() => {
    const q = addQuery.trim().toLowerCase();
    if (!q) return [];
    return moduleList
      .filter((m) => m.moduleCode.toLowerCase().includes(q) || m.title.toLowerCase().includes(q))
      .slice(0, 8);
  }, [addQuery, moduleList]);

  const semRes = validation.semesterResults[sem.id];
  const visibleCodes = issuesOnly
    ? sem.moduleCodes.filter(
        (code) => validation.moduleResults[`${sem.id}-${code}`]?.status !== 'ok',
      )
    : sem.moduleCodes;

  const isDragOver = dropTarget?.semesterId === sem.id;

  const handleSelectResult = (code: string) => {
    onAddModule(sem.id, code);
    setAddQuery('');
    setIsAdding(false);
  };

  return (
    <div
      data-semester-id={sem.id}
      className={`semester-col ${isHidden ? 'collapsed' : ''} ${sem.completed ? 'completed' : ''} ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => onDragOverSemester(e, sem.id)}
      onDrop={(e) => onDropOnSemester(e, sem.id)}
    >
      <div
        className="semester-head"
        onClick={() => {
          if (!isMobileViewport()) onToggleSemester(sem.id);
        }}
      >
        <span className="semester-title">{sem.label}</span>
        <div className="semester-stats">
          <button
            type="button"
            className={`sem-complete-btn ${sem.completed ? 'is-completed' : ''}`}
            aria-pressed={Boolean(sem.completed)}
            title={
              sem.completed
                ? 'Marked as completed (skips offering, exam clash, and MC load warnings)'
                : 'Mark semester as completed'
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompleted(sem.id);
            }}
          >
            {sem.completed ? '✓ Done' : 'Done'}
          </button>
          {semRes?.weeklyHours != null && <span>~{semRes.weeklyHours}h/wk</span>}
          <span
            className={`mc-badge ${semRes?.mcLoadWarning ? 'warn' : ''}`}
            title={semRes?.mcLoadWarning}
          >
            {semRes?.totalMcs ?? 0} MCs
          </span>
          {!isHidden && (
            <button
              type="button"
              className="icon-danger-btn"
              aria-label={`Reset ${sem.label}`}
              title={`Reset ${sem.label} (clear all modules)`}
              onClick={(e) => {
                e.stopPropagation();
                onResetSemester(sem.id);
              }}
            >
              <ResetIcon />
            </button>
          )}
          {!isHidden && sem.semester >= 3 && (
            <button
              type="button"
              className="icon-danger-btn"
              aria-label={`Delete ${sem.label}`}
              title={`Delete ${sem.label}`}
              onClick={(e) => {
                e.stopPropagation();
                onRemoveSpecialTerm(sem.id);
              }}
            >
              <TrashIcon />
            </button>
          )}
          <button
            type="button"
            className="collapse-arrow-btn"
            aria-expanded={!isHidden}
            aria-label={isHidden ? `Show ${sem.label}` : `Hide ${sem.label}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSemester(sem.id);
            }}
          >
            <svg
              className={`collapse-chevron ${isHidden ? 'collapsed' : ''}`}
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

      {!isHidden && (
        <>
          <div className="module-list">
            {visibleCodes.length === 0 ? (
              <div className="empty-sem">
                {issuesOnly
                  ? 'No flagged modules in this semester'
                  : 'No modules planned yet — drag here or click + Add Module'}
              </div>
            ) : (
              visibleCodes.map((code) => {
                const cardKey = `${sem.id}-${code}`;
                const isDragging =
                  draggedCard?.fromSemesterId === sem.id && draggedCard?.code === code;
                const dropIndicator =
                  dropTarget?.indicatorKey === cardKey ? (dropTarget.indicatorPos ?? null) : null;

                return (
                  <ModuleCard
                    key={cardKey}
                    code={code}
                    semester={sem}
                    mod={
                      customModules[code] ??
                      catalog[getCatalogKey(semAcadYear, code)] ??
                      catalog[code]
                    }
                    metadataUnavailable={Boolean(
                      failedCatalogKeys[getCatalogKey(semAcadYear, code)],
                    )}
                    validation={validation.moduleResults[cardKey]}
                    isSelected={selectedKey === cardKey}
                    isDragging={isDragging}
                    dropIndicator={dropIndicator}
                    onToggleSelect={() => onToggleModule(cardKey)}
                    onRemoveModule={() => onRemoveModule(sem.id, code)}
                    onDragStartCard={onDragStartCard}
                    onDragEndCard={onDragEndCard}
                    onDragOverCard={onDragOverCard}
                    onTouchStartCard={onTouchStartCard}
                    onTouchMoveCard={onTouchMoveCard}
                    onTouchEndCard={onTouchEndCard}
                  />
                );
              })
            )}
          </div>

          {!isAdding ? (
            <button
              type="button"
              className="add-module-sem-btn"
              onClick={() => setIsAdding(true)}
            >
              + Add Module
            </button>
          ) : (
            <div className="sem-inline-add">
              <div className="sem-inline-add-row">
                <input
                  ref={inputRef}
                  type="text"
                  className="text-input sem-inline-input"
                  aria-label={`Search ${semAcadYear} module to add to ${sem.id}`}
                  placeholder={`Search AY ${semAcadYear} modules for ${sem.id}...`}
                  value={addQuery}
                  onChange={(e) => setAddQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsAdding(false);
                      setAddQuery('');
                    } else if (e.key === 'Enter' && searchResults.length > 0) {
                      const firstAvailable = searchResults.find(
                        (item) => !sem.moduleCodes.includes(item.moduleCode),
                      );
                      if (firstAvailable) {
                        e.preventDefault();
                        handleSelectResult(firstAvailable.moduleCode);
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setIsAdding(false);
                    setAddQuery('');
                  }}
                >
                  Cancel
                </button>
              </div>

              {addQuery.trim().length > 0 && (
                <div className="sem-inline-results">
                  {searchResults.length === 0 ? (
                    <div className="sem-inline-empty">No matching modules found</div>
                  ) : (
                    searchResults.map((item) => {
                      const alreadyAdded = sem.moduleCodes.includes(item.moduleCode);
                      return (
                        <button
                          key={item.moduleCode}
                          type="button"
                          className="sem-inline-result-item"
                          disabled={alreadyAdded}
                          onClick={() => handleSelectResult(item.moduleCode)}
                        >
                          <span className="sem-inline-result-main">
                            <strong className="mono">{item.moduleCode}</strong> {item.title}
                          </span>
                          <span className="micro-tag">
                            {alreadyAdded
                              ? 'Added'
                              : item.semesters.length > 0
                                ? item.semesters
                                    .map((s) => (s <= 2 ? `Sem ${s}` : `ST ${s - 2}`))
                                    .join(', ')
                                : 'Custom'}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              <div className="sem-inline-footer">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setIsAdding(false);
                    setAddQuery('');
                    onOpenCustomModule(sem.id);
                  }}
                >
                  + Custom Module
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
