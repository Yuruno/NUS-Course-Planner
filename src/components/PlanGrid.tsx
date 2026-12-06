import type { ModuleInfo, PlanValidationResult, SemesterSlot } from '../domain/types';
import { SemesterCard } from './SemesterCard';

interface PlanGridProps {
  semesters: SemesterSlot[];
  catalog: Record<string, ModuleInfo>;
  customModules: Record<string, ModuleInfo>;
  validation: PlanValidationResult;
  issuesOnly: boolean;
  selectedKey: string | null;
  hiddenYears: Record<number, boolean>;
  hiddenSemesters: Record<string, boolean>;
  onToggleYear: (year: number) => void;
  onToggleSemester: (semId: string) => void;
  onToggleModule: (key: string) => void;
  onMoveModule: (fromSemId: string, toSemId: string, code: string) => void;
  onRemoveModule: (semId: string, code: string) => void;
  onAddSpecialTerm: (year: number, sem: 3 | 4) => void;
}

const isMobileViewport = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 1020px)').matches;

export function PlanGrid({
  semesters,
  catalog,
  customModules,
  validation,
  issuesOnly,
  selectedKey,
  hiddenYears,
  hiddenSemesters,
  onToggleYear,
  onToggleSemester,
  onToggleModule,
  onMoveModule,
  onRemoveModule,
  onAddSpecialTerm,
}: PlanGridProps) {
  const years = Array.from(new Set(semesters.map((s) => s.year))).sort((a, b) => a - b);

  return (
    <section className="plan-area" aria-label="Semester Plan">
      {years.map((year) => {
        const yearSemesters = semesters.filter((s) => s.year === year);
        const yearMcs = yearSemesters.reduce(
          (sum, s) => sum + (validation.semesterResults[s.id]?.totalMcs ?? 0),
          0,
        );
        const isYearHidden = Boolean(hiddenYears[year]);
        const hasSt1 = yearSemesters.some((s) => s.semester === 3);
        const hasSt2 = yearSemesters.some((s) => s.semester === 4);

        return (
          <div key={year} className={`year-block ${isYearHidden ? 'collapsed' : ''}`}>
            <div
              className="year-header"
              onClick={() => {
                if (!isMobileViewport()) onToggleYear(year);
              }}
            >
              <h2>Year {year}</h2>
              <div className="year-header-right">
                {!isYearHidden && (!hasSt1 || !hasSt2) && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddSpecialTerm(year, !hasSt1 ? 3 : 4);
                    }}
                  >
                    + {!hasSt1 ? 'Special Term I' : 'Special Term II'}
                  </button>
                )}
                <span className="year-mcs">{yearMcs} MCs</span>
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
                    allSemesters={semesters}
                    catalog={catalog}
                    customModules={customModules}
                    validation={validation}
                    issuesOnly={issuesOnly}
                    selectedKey={selectedKey}
                    isHidden={Boolean(hiddenSemesters[sem.id])}
                    isMobileViewport={isMobileViewport}
                    onToggleSemester={onToggleSemester}
                    onToggleModule={onToggleModule}
                    onMoveModule={onMoveModule}
                    onRemoveModule={onRemoveModule}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
