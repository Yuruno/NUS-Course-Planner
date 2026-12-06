import type { ModuleInfo, PlanValidationResult, SemesterSlot } from '../domain/types';
import { ModuleCard } from './ModuleCard';

interface SemesterCardProps {
  sem: SemesterSlot;
  allSemesters: SemesterSlot[];
  catalog: Record<string, ModuleInfo>;
  customModules: Record<string, ModuleInfo>;
  validation: PlanValidationResult;
  issuesOnly: boolean;
  selectedKey: string | null;
  isHidden: boolean;
  isMobileViewport: () => boolean;
  onToggleSemester: (semId: string) => void;
  onToggleModule: (key: string) => void;
  onMoveModule: (fromSemId: string, toSemId: string, code: string) => void;
  onRemoveModule: (semId: string, code: string) => void;
}

export function SemesterCard({
  sem,
  allSemesters,
  catalog,
  customModules,
  validation,
  issuesOnly,
  selectedKey,
  isHidden,
  isMobileViewport,
  onToggleSemester,
  onToggleModule,
  onMoveModule,
  onRemoveModule,
}: SemesterCardProps) {
  const semRes = validation.semesterResults[sem.id];
  const visibleCodes = issuesOnly
    ? sem.moduleCodes.filter(
        (code) => validation.moduleResults[`${sem.id}-${code}`]?.status !== 'ok',
      )
    : sem.moduleCodes;

  return (
    <div className={`semester-col ${isHidden ? 'collapsed' : ''}`}>
      <div
        className="semester-head"
        onClick={() => {
          if (!isMobileViewport()) onToggleSemester(sem.id);
        }}
      >
        <span className="semester-title">{sem.label}</span>
        <div className="semester-stats">
          {semRes?.weeklyHours != null && <span>~{semRes.weeklyHours}h/wk</span>}
          <span
            className={`mc-badge ${semRes?.mcLoadWarning ? 'warn' : ''}`}
            title={semRes?.mcLoadWarning}
          >
            {semRes?.totalMcs ?? 0} MCs
          </span>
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
        <div className="module-list">
          {visibleCodes.length === 0 ? (
            <div className="empty-sem">
              {issuesOnly
                ? 'No flagged modules in this semester'
                : 'No modules planned yet — search above to add'}
            </div>
          ) : (
            visibleCodes.map((code) => {
              const cardKey = `${sem.id}-${code}`;
              return (
                <ModuleCard
                  key={cardKey}
                  code={code}
                  semester={sem}
                  allSemesters={allSemesters}
                  mod={customModules[code] ?? catalog[code]}
                  validation={validation.moduleResults[cardKey]}
                  isSelected={selectedKey === cardKey}
                  onToggleSelect={() => onToggleModule(cardKey)}
                  onMoveModule={(toId) => onMoveModule(sem.id, toId, code)}
                  onRemoveModule={() => onRemoveModule(sem.id, code)}
                />
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
