import { useEffect, useMemo, useState } from 'react';
import { CustomModuleModal } from './components/CustomModuleModal';
import { ExemptionsModal } from './components/ExemptionsModal';
import { PlanGrid } from './components/PlanGrid';
import { PlannerHeader } from './components/PlannerHeader';
import { PlannerSidebar } from './components/PlannerSidebar';
import { PlannerToolbar } from './components/PlannerToolbar';
import { RequirementsModal } from './components/RequirementsModal';
import { getCatalogKey, resolveSemesterAcadYear, toApiAcadYear } from './domain/acadYear';
import { FALLBACK_MODULES } from './domain/fallbackModules';
import { createStarterPlan, getProgrammeForCohort } from './domain/templates';
import type { ModuleInfo, ModuleListItem, StudyPlan } from './domain/types';
import { validatePlan } from './domain/validator';
import { getSingaporeDateKey } from './services/dailyCache';
import { fetchModuleInfo, fetchModuleList } from './services/nusmodsApi';
import {
  addModuleToSemester,
  addNextYear,
  addSpecialTerm,
  loadPlanFromStorage,
  moveModuleBetweenSemesters,
  parseStudyPlanJson,
  removeModuleFromSemester,
  savePlanToStorage,
  toggleSemesterCompleted,
} from './storage/planStorage';
import { THEME_STORAGE_KEY, resolveInitialTheme, toggleTheme, type Theme } from './theme';

const FALLBACK_LIST: ModuleListItem[] = Object.values(FALLBACK_MODULES).map((m) => ({
  moduleCode: m.moduleCode,
  title: m.title,
  semesters: m.semesterData.map((s) => s.semester),
}));

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return resolveInitialTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      return 'dark';
    }
  });
  const [plan, setPlan] = useState<StudyPlan>(() => {
    try {
      return loadPlanFromStorage(window.localStorage);
    } catch {
      return createStarterPlan();
    }
  });
  const [moduleList, setModuleList] = useState<ModuleListItem[]>(FALLBACK_LIST);
  const [catalog, setCatalog] = useState<Record<string, ModuleInfo>>(FALLBACK_MODULES);
  const [cacheLabel, setCacheLabel] = useState<string>(`${getSingaporeDateKey()} (daily)`);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [targetSemesterId, setTargetSemesterId] = useState('Y1S1');
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hiddenYears, setHiddenYears] = useState<Record<number, boolean>>({});
  const [hiddenSemesters, setHiddenSemesters] = useState<Record<string, boolean>>({});
  const [showExemptions, setShowExemptions] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showReqModal, setShowReqModal] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    savePlanToStorage(plan, typeof window !== 'undefined' ? window.localStorage : undefined);
  }, [plan]);

  useEffect(() => {
    let active = true;
    fetchModuleList(toApiAcadYear(plan.acadYear), { staticBaseUrl: import.meta.env.BASE_URL })
      .then((res) => {
        if (!active) return;
        setModuleList(res.data);
        setCacheLabel(
          res.source === 'stale-cache' ? `${res.date} (offline cache)` : `${res.date} (daily)`,
        );
      })
      .catch(() => {
        if (active) setCacheLabel('offline fallback');
      });
    return () => {
      active = false;
    };
  }, [plan.acadYear]);

  useEffect(() => {
    let active = true;
    const needed = new Map<string, { apiYear: string; code: string }>();
    const cohortApiYear = toApiAcadYear(
      resolveSemesterAcadYear(plan.cohortYear, 1, plan.acadYear),
    );
    for (const code of plan.exemptions) {
      if (plan.customModules[code]) continue;
      needed.set(`${cohortApiYear}:${code}`, { apiYear: cohortApiYear, code });
    }
    for (const sem of plan.semesters) {
      const semApiYear = toApiAcadYear(
        resolveSemesterAcadYear(plan.cohortYear, sem.year, plan.acadYear),
      );
      for (const code of sem.moduleCodes) {
        if (plan.customModules[code]) continue;
        needed.set(`${semApiYear}:${code}`, { apiYear: semApiYear, code });
      }
    }
    const latestApiYear = toApiAcadYear(plan.acadYear);
    for (const { apiYear, code } of needed.values()) {
      fetchModuleInfo(apiYear, code, { staticBaseUrl: import.meta.env.BASE_URL })
        .then((res) => {
          if (!active) return;
          const key = getCatalogKey(apiYear, res.data.moduleCode);
          setCatalog((prev) => ({
            ...prev,
            [key]: res.data,
            ...(apiYear === latestApiYear ? { [res.data.moduleCode]: res.data } : {}),
          }));
        })
        .catch(() => {
          // keep fallback metadata if unavailable
        });
    }
    return () => {
      active = false;
    };
  }, [plan.cohortYear, plan.acadYear, plan.semesters, plan.exemptions, plan.customModules]);

  const validation = useMemo(() => validatePlan(plan, catalog), [plan, catalog]);
  const programme = useMemo(
    () => getProgrammeForCohort(plan.programmeId, plan.cohortYear),
    [plan.programmeId, plan.cohortYear],
  );
  const activeBuckets = plan.customBuckets ?? programme.buckets;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return moduleList
      .filter((m) => m.moduleCode.toLowerCase().includes(q) || m.title.toLowerCase().includes(q))
      .slice(0, 12);
  }, [searchQuery, moduleList]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nus-plan-${toApiAcadYear(plan.cohortYear)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File) => {
    try {
      setPlan(parseStudyPlanJson(await file.text()));
      setNotice(null);
    } catch {
      setNotice('Could not import JSON: invalid study plan format.');
    }
  };

  return (
    <div className="app-shell">
      <PlannerHeader
        programmeId={plan.programmeId}
        cohortYear={plan.cohortYear}
        acadYear={plan.acadYear}
        cacheLabel={cacheLabel}
        totalMcs={validation.totalMcs}
        targetMcs={programme.totalTargetMcs}
        theme={theme}
        onChangeProgramme={(id) =>
          setPlan((p) => ({ ...p, programmeId: id, customBuckets: undefined }))
        }
        onChangeCohortYear={(cy) => setPlan((p) => ({ ...p, cohortYear: cy }))}
        onChangeAcadYear={(ay) => setPlan((p) => ({ ...p, acadYear: ay }))}
        onToggleTheme={() => setTheme((t) => toggleTheme(t))}
        onImportFile={handleImportFile}
        onExportJson={handleExport}
      />

      <PlannerToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchResults={searchResults}
        targetSemesterId={targetSemesterId}
        onTargetSemesterChange={setTargetSemesterId}
        semesters={plan.semesters}
        onAddModule={(code) => {
          setPlan((p) => addModuleToSemester(p, targetSemesterId, code));
          setSearchQuery('');
          setSelectedKey(`${targetSemesterId}-${code}`);
        }}
        exemptions={plan.exemptions}
        onOpenExemptions={() => setShowExemptions(true)}
        onOpenCustomModule={() => setShowCustomModal(true)}
        issuesOnly={issuesOnly}
        issueCount={validation.issues.length}
        onToggleIssuesOnly={setIssuesOnly}
        onAddYear={() => setPlan((p) => addNextYear(p))}
      />

      {notice && (
        <div className="banner-msg">
          <span>{notice}</span>
          <button type="button" className="btn btn-sm" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      <main className="workspace">
        <PlanGrid
          semesters={plan.semesters}
          cohortYear={plan.cohortYear}
          acadYear={plan.acadYear}
          catalog={catalog}
          customModules={plan.customModules}
          moduleList={moduleList}
          validation={validation}
          issuesOnly={issuesOnly}
          selectedKey={selectedKey}
          hiddenYears={hiddenYears}
          hiddenSemesters={hiddenSemesters}
          onToggleYear={(year) => setHiddenYears((p) => ({ ...p, [year]: !p[year] }))}
          onToggleSemester={(semId) => setHiddenSemesters((p) => ({ ...p, [semId]: !p[semId] }))}
          onToggleCompleted={(semId) => setPlan((p) => toggleSemesterCompleted(p, semId))}
          onToggleModule={(key) => setSelectedKey((p) => (p === key ? null : key))}
          onMoveModule={(fromId, toId, code, targetIndex) => {
            setPlan((p) => moveModuleBetweenSemesters(p, fromId, toId, code, targetIndex));
            setSelectedKey((prev) => (prev === `${fromId}-${code}` ? `${toId}-${code}` : prev));
          }}
          onRemoveModule={(semId, code) =>
            setPlan((p) => removeModuleFromSemester(p, semId, code))
          }
          onAddModule={(semId, code) => {
            setPlan((p) => addModuleToSemester(p, semId, code));
            setSelectedKey(`${semId}-${code}`);
          }}
          onOpenCustomModule={(semId) => {
            setTargetSemesterId(semId);
            setShowCustomModal(true);
          }}
          onAddSpecialTerm={(year, sem) => setPlan((p) => addSpecialTerm(p, year, sem))}
        />
        <PlannerSidebar
          validation={validation}
          buckets={activeBuckets}
          hasCustomBuckets={Boolean(plan.customBuckets)}
          onFocusModule={(semId, code) => {
            const slot = plan.semesters.find((s) => s.id === semId);
            if (slot) setHiddenYears((p) => ({ ...p, [slot.year]: false }));
            setHiddenSemesters((p) => ({ ...p, [semId]: false }));
            setSelectedKey(`${semId}-${code}`);
          }}
          onEditRequirements={() => setShowReqModal(true)}
        />
      </main>

      {showExemptions && (
        <ExemptionsModal
          exemptions={plan.exemptions}
          onSave={(items) => setPlan((p) => ({ ...p, exemptions: items }))}
          onClose={() => setShowExemptions(false)}
        />
      )}
      {showCustomModal && (
        <CustomModuleModal
          semesterId={targetSemesterId}
          onAdd={(mod, semId) =>
            setPlan((p) =>
              addModuleToSemester(
                { ...p, customModules: { ...p.customModules, [mod.moduleCode]: mod } },
                semId,
                mod.moduleCode,
              ),
            )
          }
          onClose={() => setShowCustomModal(false)}
        />
      )}
      {showReqModal && (
        <RequirementsModal
          buckets={activeBuckets}
          onSave={(buckets) => setPlan((p) => ({ ...p, customBuckets: buckets }))}
          onReset={() => setPlan((p) => ({ ...p, customBuckets: undefined }))}
          onClose={() => setShowReqModal(false)}
        />
      )}
    </div>
  );
}

