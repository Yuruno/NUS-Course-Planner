import type { PrototypeModule } from './prototypeData';

interface ModuleInspectorProps {
  mod: PrototypeModule;
}

export function ModuleInspector({ mod }: ModuleInspectorProps) {
  return (
    <div className="module-details">
      <dl className="inspector-dl">
        <div>
          <dt>Prerequisites</dt>
          <dd>{mod.prereqSummary}</dd>
        </div>
        <div>
          <dt>Preclusions</dt>
          <dd>{mod.preclusionSummary}</dd>
        </div>
        <div>
          <dt>Workload (Lec-Tut-Lab-Proj-Prep)</dt>
          <dd className="mono">{mod.workload}</dd>
        </div>
        <div>
          <dt>Exam Schedule</dt>
          <dd>{mod.examInfo}</dd>
        </div>
        <div>
          <dt>Unlocks</dt>
          <dd>{mod.unlocks.length > 0 ? mod.unlocks.join(', ') : 'None listed'}</dd>
        </div>
      </dl>
    </div>
  );
}

