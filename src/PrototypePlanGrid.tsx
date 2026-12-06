import type { PrototypeModule, PrototypeSemester } from './prototypeData';

interface PrototypePlanGridProps {
  semesters: PrototypeSemester[];
  issuesOnly: boolean;
  selectedCode: string;
  onSelectModule: (mod: PrototypeModule) => void;
}

export function PrototypePlanGrid({
  semesters,
  issuesOnly,
  selectedCode,
  onSelectModule,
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

        return (
          <div key={year} className="year-block">
            <div className="year-header">
              <h2>Year {year}</h2>
              <span className="year-mcs">{yearMcs} MCs</span>
            </div>

            <div className="semesters-row">
              {yearSemesters.map((sem) => {
                const semMcs = sem.modules.reduce((sum, m) => sum + m.mcs, 0);
                const visibleModules = issuesOnly
                  ? sem.modules.filter((m) => m.status !== 'ok')
                  : sem.modules;

                return (
                  <div key={sem.id} className="semester-col">
                    <div className="semester-head">
                      <span className="semester-title">{sem.label}</span>
                      <div className="semester-stats">
                        <span>~{sem.weeklyHours}h/wk</span>
                        <span
                          className={`mc-badge ${sem.mcWarning ? 'warn' : ''}`}
                          title={sem.mcWarning}
                        >
                          {semMcs} MCs
                        </span>
                      </div>
                    </div>

                    <div className="module-list">
                      {visibleModules.length === 0 ? (
                        <div className="empty-sem">
                          No flagged modules in this semester
                        </div>
                      ) : (
                        visibleModules.map((mod) => (
                          <button
                            key={`${sem.id}-${mod.code}`}
                            type="button"
                            className={`module-card status-${mod.status} ${
                              selectedCode === mod.code ? 'selected' : ''
                            }`}
                            onClick={() => onSelectModule(mod)}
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
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
