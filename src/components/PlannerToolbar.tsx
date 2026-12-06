import type { ModuleListItem, SemesterSlot } from '../domain/types';

interface PlannerToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchResults: ModuleListItem[];
  targetSemesterId: string;
  onTargetSemesterChange: (semId: string) => void;
  semesters: SemesterSlot[];
  onAddModule: (code: string) => void;
  exemptions: string[];
  onOpenExemptions: () => void;
  onOpenCustomModule: () => void;
  issuesOnly: boolean;
  issueCount: number;
  onToggleIssuesOnly: (val: boolean) => void;
  onAddYear: () => void;
}

export function PlannerToolbar({
  searchQuery,
  onSearchChange,
  searchResults,
  targetSemesterId,
  onTargetSemesterChange,
  semesters,
  onAddModule,
  exemptions,
  onOpenExemptions,
  onOpenCustomModule,
  issuesOnly,
  issueCount,
  onToggleIssuesOnly,
  onAddYear,
}: PlannerToolbarProps) {
  return (
    <div className="toolbar">
      <div className="search-bar-group">
        <div className="search-wrap">
          <input
            type="text"
            className="text-input"
            placeholder="Search NUS modules to add (e.g. CS2040S, MA1521, ST2334)..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchResults.length > 0 && (
            <div className="search-dropdown">
              {searchResults.map((item) => (
                <div
                  key={item.moduleCode}
                  className="search-item"
                  onClick={() => onAddModule(item.moduleCode)}
                >
                  <div>
                    <strong className="mono">{item.moduleCode}</strong> {item.title}
                  </div>
                  <span className="micro-tag">
                    {item.semesters.length > 0
                      ? item.semesters
                          .map((s) => (s <= 2 ? `Sem ${s}` : `ST ${s - 2}`))
                          .join(', ')
                      : 'Custom'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <select
          aria-label="Target semester for adding module"
          className="select-input"
          value={targetSemesterId}
          onChange={(e) => onTargetSemesterChange(e.target.value)}
        >
          {semesters.map((s) => (
            <option key={s.id} value={s.id}>
              Add to {s.id}
            </option>
          ))}
        </select>

        <button type="button" className="btn btn-sm" onClick={onOpenCustomModule}>
          + Custom Module
        </button>
      </div>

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
