import type { DragEvent, TouchEvent } from 'react';
import { checkCorequisites } from '../domain/corequisite';
import { extractPrecludedCodes } from '../domain/preclusion';
import { formatPrereqTree } from '../domain/prereq';
import { computeWeeklyWorkloadHours, formatSemesterName, parseModuleCredits } from '../domain/scheduleChecks';
import type { ModuleInfo, ModuleValidation, SemesterSlot } from '../domain/types';
import { TrashIcon } from './TrashIcon';

interface ModuleCardProps {
  code: string;
  semester: SemesterSlot;
  mod: ModuleInfo | undefined;
  metadataUnavailable?: boolean;
  validation: ModuleValidation | undefined;
  isSelected: boolean;
  isDragging: boolean;
  dropIndicator: 'before' | 'after' | null;
  onToggleSelect: () => void;
  onRemoveModule: () => void;
  onDragStartCard: (e: DragEvent<HTMLDivElement>, semId: string, code: string) => void;
  onDragEndCard: () => void;
  onDragOverCard: (
    e: DragEvent<HTMLDivElement>,
    semId: string,
    code: string,
    position: 'before' | 'after',
  ) => void;
  onTouchStartCard: (e: TouchEvent<HTMLDivElement>, semId: string, code: string) => void;
  onTouchMoveCard: (e: TouchEvent<HTMLDivElement>) => void;
  onTouchEndCard: () => void;
}

export function ModuleCard({
  code,
  semester,
  mod,
  metadataUnavailable,
  validation,
  isSelected,
  isDragging,
  dropIndicator,
  onToggleSelect,
  onRemoveModule,
  onDragStartCard,
  onDragEndCard,
  onDragOverCard,
  onTouchStartCard,
  onTouchMoveCard,
  onTouchEndCard,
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

  const cardClasses = [
    'module-card',
    `status-${status}`,
    isSelected ? 'selected' : '',
    isDragging ? 'dragging' : '',
    dropIndicator === 'before' ? 'drop-before' : '',
    dropIndicator === 'after' ? 'drop-after' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      data-module-card={code}
      data-sem-id={semester.id}
      className={cardClasses}
      aria-expanded={isSelected}
      onClick={onToggleSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggleSelect();
        }
      }}
      onDragStart={(e) => onDragStartCard(e, semester.id, code)}
      onDragEnd={onDragEndCard}
      onDragOver={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const pos = e.clientY - rect.top < rect.height / 2 ? 'before' : 'after';
        onDragOverCard(e, semester.id, code, pos);
      }}
      onTouchStart={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('button, input, select, textarea, a')) return;
        onTouchStartCard(e, semester.id, code);
      }}
      onTouchMove={onTouchMoveCard}
      onTouchEnd={onTouchEndCard}
      onTouchCancel={onTouchEndCard}
    >
      <div className="module-card-top">
        <span className="module-code">{code}</span>
        <div className="module-card-right">
          <span className="module-mc">{mcs} MCs</span>
          {status !== 'ok' && <span className={`status-tag ${status}`}>{statusLabel}</span>}
          <button
            type="button"
            className="icon-danger-btn"
            aria-label={`Remove ${code}`}
            title={`Remove ${code}`}
            onClick={(e) => {
              e.stopPropagation();
              onRemoveModule();
            }}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      <div className="module-title">
        {mod?.title ?? (metadataUnavailable ? 'Metadata unavailable' : 'Loading module metadata...')}
      </div>

      {tags.length > 0 && (
        <div className="module-tags">
          {tags.map((tag) => (
            <span key={tag} className="micro-tag">
              {tag}
            </span>
          ))}
        </div>
      )}

      {validation && validation.issues.length > 0 && (
        <div className="module-issues-highlight" role="alert">
          {validation.issues.map((iss) => (
            <div key={iss.id} className={`module-issue-pill ${iss.severity}`}>
              <span className="module-issue-badge">
                {iss.severity === 'error' ? 'Error' : 'Warning'}
              </span>
              <span>{iss.detail}</span>
            </div>
          ))}
        </div>
      )}

      {isSelected && (
        <div className="module-details" onClick={(e) => e.stopPropagation()}>
          <dl className="inspector-dl">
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
        </div>
      )}
    </div>
  );
}
