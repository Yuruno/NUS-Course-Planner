import {
  PROTOTYPE_ISSUES,
  PROTOTYPE_REQUIREMENTS,
  type PrototypeModule,
} from './prototypeData';

interface PrototypeSidebarProps {
  selectedModule: PrototypeModule;
  onSelectCode: (code: string) => void;
}

export function PrototypeSidebar({
  selectedModule,
  onSelectCode,
}: PrototypeSidebarProps) {
  return (
    <aside className="sidebar" aria-label="Checks, Requirements and Inspector">
      <section className="panel">
        <div className="panel-head">
          <h3>Checks &amp; Issues</h3>
          <span className="micro-tag">2 errors · 2 warnings</span>
        </div>
        <div className="issue-list">
          {PROTOTYPE_ISSUES.map((issue) => (
            <button
              key={issue.id}
              type="button"
              className={`issue-item ${issue.severity}`}
              onClick={() => {
                if (issue.moduleCode) onSelectCode(issue.moduleCode);
              }}
            >
              <div className="issue-item-title">{issue.title}</div>
              <div>{issue.detail}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Course Requirements</h3>
          <span className="micro-tag">Sample Template</span>
        </div>
        <div className="req-list">
          {PROTOTYPE_REQUIREMENTS.map((req) => {
            const pct = Math.min(
              100,
              Math.round((req.completedMcs / req.targetMcs) * 100),
            );
            return (
              <div key={req.name}>
                <div className="req-row-head">
                  <span>{req.name}</span>
                  <span>
                    {req.completedMcs} / {req.targetMcs} MCs
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${pct === 100 ? 'done' : ''}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>
            Inspector · <span className="mono">{selectedModule.code}</span>
          </h3>
          {selectedModule.status !== 'ok' && (
            <span className={`status-tag ${selectedModule.status}`}>
              {selectedModule.statusLabel}
            </span>
          )}
        </div>
        <dl className="inspector-dl">
          <div>
            <dt>Title</dt>
            <dd>{selectedModule.title}</dd>
          </div>
          <div>
            <dt>Prerequisites</dt>
            <dd>{selectedModule.prereqSummary}</dd>
          </div>
          <div>
            <dt>Preclusions</dt>
            <dd>{selectedModule.preclusionSummary}</dd>
          </div>
          <div>
            <dt>Workload (Lec-Tut-Lab-Proj-Prep)</dt>
            <dd className="mono">{selectedModule.workload}</dd>
          </div>
          <div>
            <dt>Exam Schedule</dt>
            <dd>{selectedModule.examInfo}</dd>
          </div>
          <div>
            <dt>Unlocks</dt>
            <dd>
              {selectedModule.unlocks.length > 0
                ? selectedModule.unlocks.join(', ')
                : 'None listed'}
            </dd>
          </div>
        </dl>
      </section>
    </aside>
  );
}
