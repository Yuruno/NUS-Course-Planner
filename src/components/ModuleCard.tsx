import { checkCorequisites } from '../domain/corequisite';
import { extractPrecludedCodes } from '../domain/preclusion';
import { formatPrereqTree } from '../domain/prereq';
import { computeWeeklyWorkloadHours, formatSemesterName, parseModuleCredits } from '../domain/scheduleChecks';
import type { ModuleInfo, ModuleValidation, SemesterSlot } from '../domain/types';

interface ModuleCardProps {
  code: string;
  semester: SemesterSlot;
  allSemesters: SemesterSlot[];
  mod: ModuleInfo | undefined;
  validation: ModuleValidation | undefined;
  isSelected: boolean;
  onToggleSelect: () => void;
  onMoveModule: (toSemesterId: string) => void;
  onRemoveModule: () => void;
}

export function ModuleCard({
  code,
  semester,
  allSemesters,
  mod,
  validation,
  isSelected,
  onToggleSelect,
  onMoveModule,
  onRemoveModule,
}: ModuleCardProps) {
  const status = validation?.status ?? 'ok';
  const statusLabel = validation?.statusLabel ?? 'OK';
  const mcs = parseModuleCredits(mod);
  const weeklyHrs = mod ? computeWeeklyWorkloadHours(mod.workload) : null;
  const offering = mod?.semesterData.find((s) => s.semester === semester.semester);

  const tags: string[] = [];
  if (mod?.attributes?.su) tags.push('S/U');
  if (mod?.attributes?.year) tags.push('Year-long');
  if (mod?.isCustom) tags.push('Custom');
  if (mod && mod.semesterData.length > 0) {
    tags.push(
      mod.semesterData
        .map((s) => (s.semester <= 2 ? `Sem ${s.semester}` : `ST ${s.semester - 2}`))
        .join(' & '),
    );
  }
  if (offering?.examDate) {
    tags.push(`Exam ${offering.examDate.slice(5, 10)}`);
  }

  const prereqText = mod?.prereqTree
    ? formatPrereqTree(mod.prereqTree)
    : mod?.prerequisite || 'None';
  const coreqText = mod
    ? checkCorequisites(mod, new Set()).requiredSummary
    : 'None';
  const precludedCodes = mod ? extractPrecludedCodes(mod) : [];
  const workloadText = Array.isArray(mod?.workload)
    ? `${mod.workload.join('-')} (${weeklyHrs ?? 0} hrs/wk)`
    : weeklyHrs !== null
      ? `${weeklyHrs} hrs/wk`
      : 'Not listed';
  const examText = offering?.examDate
    ? `${offering.examDate.slice(0, 10)} · ${offering.examDuration ?? 120} mins`
    : 'No Exam listed';

  return (
    <div
      role="button"
      tabIndex={0}
      className={`module-card status-${status} ${isSelected ? 'selected' : ''}`}
      aria-expanded={isSelected}
      onClick={onToggleSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggleSelect();
        }
      }}
    >
      <div className="module-card-top">
        <span className="module-code">{code}</span>
        <div className="module-card-right">
          <span className="module-mc">{mcs} MCs</span>
          {status !== 'ok' && <span className={`status-tag ${status}`}>{statusLabel}</span>}
        </div>
      </div>

      <div className="module-title">{mod?.title ?? 'Loading module metadata...'}</div>

      {tags.length > 0 && (
        <div className="module-tags">
          {tags.map((tag) => (
            <span key={tag} className="micro-tag">
              {tag}
            </span>
          ))}
        </div>
      )}

      {isSelected && (
        <div className="module-details" onClick={(e) => e.stopPropagation()}>
          <dl className="inspector-dl">
            {validation && validation.issues.length > 0 && (
              <div>
                <dt>Flagged Issues</dt>
                <dd>
                  {validation.issues.map((iss) => (
                    <div key={iss.id}>{iss.detail}</div>
                  ))}
                </dd>
              </div>
            )}
            <div>
              <dt>Prerequisites</dt>
              <dd>{prereqText}</dd>
            </div>
            {coreqText !== 'None' && (
              <div>
                <dt>Corequisites</dt>
                <dd>{coreqText}</dd>
              </div>
            )}
            <div>
              <dt>Preclusions</dt>
              <dd>
                {precludedCodes.length > 0
                  ? precludedCodes.join(', ')
                  : mod?.preclusion || 'None'}
              </dd>
            </div>
            <div>
              <dt>Workload (Lec-Tut-Lab-Proj-Prep)</dt>
              <dd className="mono">{workloadText}</dd>
            </div>
            <div>
              <dt>Exam ({formatSemesterName(semester.semester)})</dt>
              <dd>{examText}</dd>
            </div>
            <div>
              <dt>Unlocks</dt>
              <dd>
                {mod?.fulfillRequirements && mod.fulfillRequirements.length > 0
                  ? mod.fulfillRequirements.slice(0, 10).join(', ') +
                    (mod.fulfillRequirements.length > 10
                      ? ` (+${mod.fulfillRequirements.length - 10} more)`
                      : '')
                  : 'None listed'}
              </dd>
            </div>
          </dl>

          <div className="card-actions">
            <select
              aria-label={`Move ${code} to semester`}
              className="select-input"
              value={semester.id}
              onChange={(e) => onMoveModule(e.target.value)}
            >
              {allSemesters.map((s) => (
                <option key={s.id} value={s.id}>
                  Move to {s.id}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={onRemoveModule}
            >
              Remove
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
