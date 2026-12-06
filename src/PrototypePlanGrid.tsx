import { ModuleInspector } from './ModuleInspector';
import type { PrototypeSemester } from './prototypeData';

interface PrototypePlanGridProps {
  semesters: PrototypeSemester[];
  issuesOnly: boolean;
  selectedKey: string | null;
  hiddenYears: Record<number, boolean>;
  hiddenSemesters: Record<string, boolean>;
  onToggleYear: (year: number) => void;
  onToggleSemester: (semId: string) => void;
  onToggleModule: (key: string) => void;
}

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 1020px)').matches;
}

function CollapseArrow({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      className={`collapse-chevron ${collapsed ? 'collapsed' : ''}`}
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
  );
}

export function PrototypePlanGrid({
  semesters,
  issuesOnly,
  selectedKey,
  hiddenYears,
  hiddenSemesters,
  onToggleYear,
  onToggleSemester,
  onToggleModule,
}: PrototypePlanGridProps) {
  const years = [1, 2];

  return (
    <section className="plan-area" aria-label="Semester Plan">
      {years.map((year) => {
        const yearSemesters = semesters.filter((s) => s.year === year);
        const yearMcs = yearSemesters.reduce(
          (sum, s) => sum + s.modules.reduce((mSum, m) => mSum + m.mcs, 0),
          0,
        );
        const isYearHidden = Boolean(hiddenYears[year]);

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
                  <CollapseArrow collapsed={isYearHidden} />
                </button>
              </div>
            </div>

            {!isYearHidden && (
              <div className="semesters-row">
                {yearSemesters.map((sem) => {
                  const semMcs = sem.modules.reduce((sum, m) => sum + m.mcs, 0);
                  const visibleModules = issuesOnly
                    ? sem.modules.filter((m) => m.status !== 'ok')
                    : sem.modules;
                  const isSemHidden = Boolean(hiddenSemesters[sem.id]);

                  return (
                    <div
                      key={sem.id}
                      className={`semester-col ${isSemHidden ? 'collapsed' : ''}`}
                    >
                      <div
                        className="semester-head"
                        onClick={() => {
                          if (!isMobileViewport()) onToggleSemester(sem.id);
                        }}
                      >
                        <span className="semester-title">{sem.label}</span>
                        <div className="semester-stats">
                          <span>~{sem.weeklyHours}h/wk</span>
                          <span
                            className={`mc-badge ${sem.mcWarning ? 'warn' : ''}`}
                            title={sem.mcWarning}
                          >
                            {semMcs} MCs
                          </span>
                          <button
                            type="button"
                            className="collapse-arrow-btn"
                            aria-expanded={!isSemHidden}
                            aria-label={
                              isSemHidden
                                ? `Show ${sem.label}`
                                : `Hide ${sem.label}`
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleSemester(sem.id);
                            }}
                          >
                            <CollapseArrow collapsed={isSemHidden} />
                          </button>
                        </div>
                      </div>

                      {!isSemHidden && (
                        <div className="module-list">
                          {visibleModules.length === 0 ? (
                            <div className="empty-sem">
                              No flagged modules in this semester
                            </div>
                          ) : (
                            visibleModules.map((mod) => {
                              const cardKey = `${sem.id}-${mod.code}`;
                              const isSelected = selectedKey === cardKey;

                              return (
                                <div
                                  key={cardKey}
                                  role="button"
                                  tabIndex={0}
                                  className={`module-card status-${mod.status} ${
                                    isSelected ? 'selected' : ''
                                  }`}
                                  aria-expanded={isSelected}
                                  onClick={() => onToggleModule(cardKey)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      onToggleModule(cardKey);
                                    }
                                  }}
                                >
                                  <div className="module-card-top">
                                    <span className="module-code">{mod.code}</span>
                                    <div className="module-card-right">
                                      <span className="module-mc">{mod.mcs} MCs</span>
                                      {mod.status !== 'ok' && (
                                        <span className={`status-tag ${mod.status}`}>
                                          {mod.statusLabel}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="module-title">{mod.title}</div>
                                  <div className="module-tags">
                                    {mod.tags.map((tag) => (
                                      <span key={tag} className="micro-tag">
                                        {tag}
                                      </span>
                                    ))}
                                  </div>

                                  {isSelected && <ModuleInspector mod={mod} />}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
