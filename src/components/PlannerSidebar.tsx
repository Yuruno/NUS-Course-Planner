import type { PlanValidationResult, RequirementBucket } from '../domain/types';

interface PlannerSidebarProps {
  validation: PlanValidationResult;
  buckets: RequirementBucket[];
  hasCustomBuckets: boolean;
  onFocusModule: (semesterId: string, moduleCode: string) => void;
  onEditRequirements: () => void;
}

export function PlannerSidebar({
  validation,
  hasCustomBuckets,
  onFocusModule,
  onEditRequirements,
}: PlannerSidebarProps) {
  return (
    <aside className="sidebar" aria-label="Checks and Course Requirements">
      <section className="panel">
        <div className="panel-head">
          <h3>Checks &amp; Issues</h3>
          <span className="micro-tag">
            {validation.errorCount} errors · {validation.warningCount} warnings
          </span>
        </div>

        {validation.issues.length === 0 ? (
          <div className="empty-sem">No errors or warnings detected in current plan.</div>
        ) : (
          <div className="issue-list">
            {validation.issues.map((issue) => (
              <button
                key={issue.id}
                type="button"
                className={`issue-item ${issue.severity}`}
                onClick={() => {
                  if (issue.semesterId && issue.moduleCode) {
                    onFocusModule(issue.semesterId, issue.moduleCode);
                  }
                }}
              >
                <div className="issue-item-title">{issue.title}</div>
                <div>{issue.detail}</div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Course Requirements</h3>
          <button type="button" className="btn btn-sm" onClick={onEditRequirements}>
            {hasCustomBuckets ? 'Edit (Custom)' : 'Customize'}
          </button>
        </div>

        <div className="req-list">
          {validation.requirementProgress.map((req) => {
            const pct =
              req.targetMcs > 0
                ? Math.min(100, Math.round((req.completedMcs / req.targetMcs) * 100))
                : 100;
            return (
              <div key={req.bucketId} title={req.matchedModules.join(', ')}>
                <div className="req-row-head">
                  <span>{req.name}</span>
                  <span>
                    {req.completedMcs} / {req.targetMcs} MCs
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${req.satisfied ? 'done' : ''}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
