import { useMemo, useRef, type ChangeEvent } from 'react';
import { compareAcadYears, getAvailableAcadYears } from '../domain/acadYear';
import { COURSE_PROGRAMMES } from '../domain/templates';
import type { Theme } from '../theme';

interface PlannerHeaderProps {
  programmeId: string;
  cohortYear: string;
  cacheLabel: string;
  totalMcs: number;
  targetMcs: number;
  theme: Theme;
  onChangeProgramme: (id: string) => void;
  onChangeCohortYear: (ay: string) => void;
  onToggleTheme: () => void;
  onImportFile: (file: File) => void;
  onExportJson: () => void;
}

export function PlannerHeader({
  programmeId,
  cohortYear,
  cacheLabel,
  totalMcs,
  targetMcs,
  theme,
  onChangeProgramme,
  onChangeCohortYear,
  onToggleTheme,
  onImportFile,
  onExportJson,
}: PlannerHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const cohortYearOptions = useMemo(() => {
    const set = new Set(getAvailableAcadYears());
    if (cohortYear) set.add(cohortYear);
    return Array.from(set).sort((a, b) => compareAcadYears(b, a));
  }, [cohortYear]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportFile(file);
    e.target.value = '';
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <h1>NUS Course Planner</h1>
        </div>
        <div className="topbar-controls">
          <select
            aria-label="Course Programme"
            className="select-input"
            value={programmeId}
            onChange={(e) => onChangeProgramme(e.target.value)}
          >
            {COURSE_PROGRAMMES.map((prog) => (
              <option key={prog.id} value={prog.id}>
                {prog.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Matriculation Cohort"
            className="select-input"
            value={cohortYear}
            onChange={(e) => onChangeCohortYear(e.target.value)}
            title="Matriculation cohort (sets degree requirement revision & maps each Year to its Academic Year catalog)"
          >
            {cohortYearOptions.map((ay) => (
              <option key={ay} value={ay}>
                Cohort {ay}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="topbar-right">
        <span className="cache-note">NUSMods cache: {cacheLabel}</span>
        <div className="stat-pill">
          Planned: <strong>{totalMcs}</strong> / {targetMcs} MCs
        </div>
        <button
          type="button"
          className="btn"
          onClick={onToggleTheme}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          hidden
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn"
          onClick={() => fileInputRef.current?.click()}
        >
          Import JSON
        </button>
        <button type="button" className="btn btn-primary" onClick={onExportJson}>
          Export JSON
        </button>
      </div>
    </header>
  );
}
