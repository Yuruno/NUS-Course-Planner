import { useRef, type ChangeEvent } from 'react';
import { COURSE_PROGRAMMES } from '../domain/templates';
import type { Theme } from '../theme';

const ACAD_YEARS = ['2025/2026', '2024/2025'];

interface PlannerHeaderProps {
  programmeId: string;
  acadYear: string;
  cacheLabel: string;
  totalMcs: number;
  targetMcs: number;
  theme: Theme;
  onChangeProgramme: (id: string) => void;
  onChangeAcadYear: (ay: string) => void;
  onToggleTheme: () => void;
  onImportFile: (file: File) => void;
  onExportJson: () => void;
}

export function PlannerHeader({
  programmeId,
  acadYear,
  cacheLabel,
  totalMcs,
  targetMcs,
  theme,
  onChangeProgramme,
  onChangeAcadYear,
  onToggleTheme,
  onImportFile,
  onExportJson,
}: PlannerHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
            aria-label="Academic Year"
            className="select-input"
            value={acadYear}
            onChange={(e) => onChangeAcadYear(e.target.value)}
          >
            {ACAD_YEARS.map((ay) => (
              <option key={ay} value={ay}>
                {ay}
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
