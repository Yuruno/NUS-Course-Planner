interface PlannerToolbarProps {
  exemptions: string[];
  onOpenExemptions: () => void;
  issuesOnly: boolean;
  issueCount: number;
  onToggleIssuesOnly: (val: boolean) => void;
  onAddYear: () => void;
}

export function PlannerToolbar({
  exemptions,
  onOpenExemptions,
  issuesOnly,
  issueCount,
  onToggleIssuesOnly,
  onAddYear,
}: PlannerToolbarProps) {
  return (
    <div className="toolbar">
      <div className="toolbar-meta">
        <button
          type="button"
          className="exemptions-pill"
          style={{ cursor: 'pointer' }}
          onClick={onOpenExemptions}
        >
          Exemptions:{' '}
          <code>{exemptions.length > 0 ? exemptions.join(', ') : 'None'}</code> (Edit)
        </button>
        <button
          type="button"
          className={`btn btn-sm ${!issuesOnly ? 'btn-active' : ''}`}
          onClick={() => onToggleIssuesOnly(false)}
        >
          All Modules
        </button>
        <button
          type="button"
          className={`btn btn-sm ${issuesOnly ? 'btn-active' : ''}`}
          onClick={() => onToggleIssuesOnly(true)}
        >
          Issues Only ({issueCount})
        </button>
        <button type="button" className="btn btn-sm" onClick={onAddYear}>
          + Add Year
        </button>
      </div>
    </div>
  );
}
