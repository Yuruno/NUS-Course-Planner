import { useEffect, useMemo, useState } from 'react';
import { PrototypePlanGrid } from './PrototypePlanGrid';
import { PrototypeSidebar } from './PrototypeSidebar';
import {
  PROTOTYPE_ISSUES,
  PROTOTYPE_SEMESTERS,
  SAMPLE_SEARCH_MODULES,
} from './prototypeData';
import {
  THEME_STORAGE_KEY,
  resolveInitialTheme,
  toggleTheme,
  type Theme,
} from './theme';

function getInitialTheme(): Theme {
  try {
    return resolveInitialTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [programme, setProgramme] = useState('BComp Computer Science (Honours)');
  const [acadYear, setAcadYear] = useState('2025/2026');
  const [searchQuery, setSearchQuery] = useState('');
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>('Y1S2-CS2040S');
  const [hiddenYears, setHiddenYears] = useState<Record<number, boolean>>({});
  const [hiddenSemesters, setHiddenSemesters] = useState<Record<string, boolean>>({});

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const allModules = useMemo(
    () => PROTOTYPE_SEMESTERS.flatMap((sem) => sem.modules),
    [],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SAMPLE_SEARCH_MODULES.filter(
      (m) =>
        m.code.toLowerCase().includes(q) || m.title.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const focusModuleByCode = (code: string) => {
    for (const sem of PROTOTYPE_SEMESTERS) {
      const found = sem.modules.find((m) => m.code === code);
      if (found) {
        setHiddenYears((prev) => ({ ...prev, [sem.year]: false }));
        setHiddenSemesters((prev) => ({ ...prev, [sem.id]: false }));
        setSelectedKey(`${sem.id}-${found.code}`);
        return;
      }
    }
  };

  const totalMcs = allModules.reduce((sum, m) => sum + m.mcs, 0);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">
            <h1>NUS Course Planner</h1>
            <span className="badge-proto">UI Look Review</span>
          </div>

          <div className="topbar-controls">
            <select
              aria-label="Course Programme"
              className="select-input"
              value={programme}
              onChange={(e) => setProgramme(e.target.value)}
            >
              <option>BComp Computer Science (Honours)</option>
              <option>BComp Information Security</option>
              <option>BEng Computer Engineering</option>
              <option>BSc Data Science and Analytics</option>
              <option>Custom Course Plan</option>
            </select>

            <select
              aria-label="Academic Year"
              className="select-input"
              value={acadYear}
              onChange={(e) => setAcadYear(e.target.value)}
            >
              <option>2025/2026</option>
              <option>2024/2025</option>
            </select>
          </div>
        </div>

        <div className="topbar-right">
          <span className="cache-note">NUSMods cache: 2026-12-06 (daily)</span>
          <div className="stat-pill">
            Planned: <strong>{totalMcs}</strong> / 160 MCs
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => setTheme((t) => toggleTheme(t))}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button type="button" className="btn">
            Import JSON
          </button>
          <button type="button" className="btn btn-primary">
            Export JSON
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="search-wrap">
          <input
            type="text"
            className="text-input"
            placeholder="Search NUS modules to add (try CS2040S, MA1521, ST2334)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchResults.length > 0 && (
            <div className="search-dropdown">
              {searchResults.map((item) => (
                <div
                  key={item.code}
                  className="search-item"
                  onClick={() => {
                    focusModuleByCode(item.code);
                    setSearchQuery('');
                  }}
                >
                  <div>
                    <strong className="mono">{item.code}</strong> {item.title}
                  </div>
                  <span className="micro-tag">
                    {item.mcs} MCs · {item.sem}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="toolbar-meta">
          <div className="exemptions-pill">
            Exemptions: <code>MA1301</code> (4 MCs)
          </div>
          <button
            type="button"
            className={`btn btn-sm ${!issuesOnly ? 'btn-active' : ''}`}
            onClick={() => setIssuesOnly(false)}
          >
            All Modules
          </button>
          <button
            type="button"
            className={`btn btn-sm ${issuesOnly ? 'btn-active' : ''}`}
            onClick={() => setIssuesOnly(true)}
          >
            Issues Only ({PROTOTYPE_ISSUES.length})
          </button>
          <button type="button" className="btn btn-sm">
            + Add Year / Special Term
          </button>
        </div>
      </div>

      <main className="workspace">
        <PrototypePlanGrid
          semesters={PROTOTYPE_SEMESTERS}
          issuesOnly={issuesOnly}
          selectedKey={selectedKey}
          hiddenYears={hiddenYears}
          hiddenSemesters={hiddenSemesters}
          onToggleYear={(year) =>
            setHiddenYears((prev) => ({ ...prev, [year]: !prev[year] }))
          }
          onToggleSemester={(semId) =>
            setHiddenSemesters((prev) => ({ ...prev, [semId]: !prev[semId] }))
          }
          onToggleModule={(key) =>
            setSelectedKey((prev) => (prev === key ? null : key))
          }
        />
        <PrototypeSidebar onSelectCode={focusModuleByCode} />
      </main>
    </div>
  );
}

