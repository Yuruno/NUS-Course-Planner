import { useEffect, useMemo, useRef, useState } from 'react';
import { CustomModuleModal } from './components/CustomModuleModal';
import { ExemptionsModal } from './components/ExemptionsModal';
import { PlanGrid } from './components/PlanGrid';
import { PlannerHeader } from './components/PlannerHeader';
import { PlannerSidebar } from './components/PlannerSidebar';
import { PlannerToolbar } from './components/PlannerToolbar';
import { RequirementsModal } from './components/RequirementsModal';
import {
  getCatalogKey,
  getCurrentAcadYear,
  resolveSemesterAcadYear,
  toApiAcadYear,
} from './domain/acadYear';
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
  removeSpecialTerm,
  resetSemester,
  resetYear,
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
    const currentAy = getCurrentAcadYear();
    try {
      const loaded = loadPlanFromStorage(window.localStorage);
      return { ...loaded, acadYear: currentAy };
    } catch {
      return createStarterPlan(currentAy);
    }
  });
  const [moduleListsByYear, setModuleListsByYear] = useState<Record<string, ModuleListItem[]>>({});
  const [catalog, setCatalog] = useState<Record<string, ModuleInfo>>(FALLBACK_MODULES);
  const [failedCatalogKeys, setFailedCatalogKeys] = useState<Record<string, boolean>>({});
  const fetchedCatalogKeysRef = useRef<Set<string>>(new Set());
  const [cacheLabel, setCacheLabel] = useState<string>(`${getSingaporeDateKey()} (daily)`);
  const [notice, setNotice] = useState<string | null>(null);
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

  const resolvedYearAys = useMemo(() => {
    const years = new Set<string>();
    for (const sem of plan.semesters) {
      years.add(resolveSemesterAcadYear(plan.cohortYear, sem.year, plan.acadYear));
    }
    return Array.from(years);
  }, [plan.cohortYear, plan.semesters, plan.acadYear]);

  useEffect(() => {
    let active = true;
    const tasks = resolvedYearAys.map(async (ay) => {
      const res = await fetchModuleList(toApiAcadYear(ay), {
        staticBaseUrl: import.meta.env.BASE_URL,
      });
      if (active) {
        setModuleListsByYear((prev) => ({ ...prev, [ay]: res.data }));
      }
      return res;
    });

    void Promise.allSettled(tasks).then((results) => {
      if (!active) return;
      const fulfilled = results
        .filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof fetchModuleList>>> =>
          r.status === 'fulfilled',
        )
        .map((r) => r.value);
      if (fulfilled.length === 0) {
        setCacheLabel('offline fallback');
        return;
      }
      const fresh = fulfilled.find((r) => r.source !== 'stale-cache');
      if (fresh) {
        setCacheLabel(`${fresh.date} (daily)`);
      } else {
        setCacheLabel(`${fulfilled[0].date} (offline cache)`);
      }
    });

    return () => {
      active = false;
    };
  }, [resolvedYearAys]);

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
      const key = getCatalogKey(apiYear, code);
      if (fetchedCatalogKeysRef.current.has(key)) continue;
      fetchedCatalogKeysRef.current.add(key);

      fetchModuleInfo(apiYear, code, { staticBaseUrl: import.meta.env.BASE_URL })
        .then((res) => {
          if (!active) return;
          const resolvedKey = getCatalogKey(apiYear, res.data.moduleCode);
          setFailedCatalogKeys((prev) => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
          });
          setCatalog((prev) => {
            const sameKey = prev[resolvedKey] === res.data;
            const sameLatest =
              apiYear !== latestApiYear || prev[res.data.moduleCode] === res.data;
            if (sameKey && sameLatest) return prev;
            return {
              ...prev,
              [resolvedKey]: res.data,
              ...(apiYear === latestApiYear ? { [res.data.moduleCode]: res.data } : {}),
            };
          });
        })
        .catch(() => {
          fetchedCatalogKeysRef.current.delete(key);
          if (active) {
            setFailedCatalogKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
          }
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
  const totalTargetMcs = plan.customBuckets
    ? plan.customBuckets.reduce((sum, b) => sum + b.targetMcs, 0)
    : programme.totalTargetMcs;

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
      const imported = parseStudyPlanJson(await file.text());
      setPlan({ ...imported, acadYear: getCurrentAcadYear() });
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
        cacheLabel={cacheLabel}
        totalMcs={validation.totalMcs}
        targetMcs={totalTargetMcs}
        theme={theme}
        onChangeProgramme={(id) =>
          setPlan((p) => ({ ...p, programmeId: id, customBuckets: undefined }))
        }
        onChangeCohortYear={(cy) => setPlan((p) => ({ ...p, cohortYear: cy }))}
        onToggleTheme={() => setTheme((t) => toggleTheme(t))}
        onImportFile={handleImportFile}
        onExportJson={handleExport}
      />

      <PlannerToolbar
        exemptions={plan.exemptions}
        onOpenExemptions={() => setShowExemptions(true)}
        issuesOnly={issuesOnly}
        issueCount={validation.issues.length}
        onToggleIssuesOnly={setIssuesOnly}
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
          failedCatalogKeys={failedCatalogKeys}
          customModules={plan.customModules}
          moduleListsByYear={moduleListsByYear}
          fallbackModuleList={FALLBACK_LIST}
          validation={validation}
          issuesOnly={issuesOnly}
          selectedKey={selectedKey}
          hiddenYears={hiddenYears}
          hiddenSemesters={hiddenSemesters}
          onToggleYear={(year) => setHiddenYears((p) => ({ ...p, [year]: !p[year] }))}
          onToggleSemester={(semId) => setHiddenSemesters((p) => ({ ...p, [semId]: !p[semId] }))}
          onToggleCompleted={(semId) => setPlan((p) => toggleSemesterCompleted(p, semId))}
          onResetSemester={(semId) => {
            setPlan((p) => resetSemester(p, semId));
            setSelectedKey((prev) => (prev?.startsWith(`${semId}-`) ? null : prev));
          }}
          onRemoveSpecialTerm={(semId) => {
            setPlan((p) => removeSpecialTerm(p, semId));
            setSelectedKey((prev) => (prev?.startsWith(`${semId}-`) ? null : prev));
          }}
          onResetYear={(year) => {
            const yearSemIds = new Set(
              plan.semesters.filter((s) => s.year === year).map((s) => s.id),
            );
            setPlan((p) => resetYear(p, year));
            setSelectedKey((prev) => {
              if (!prev) return prev;
              const dashIdx = prev.indexOf('-');
              const semId = dashIdx === -1 ? prev : prev.slice(0, dashIdx);
              return yearSemIds.has(semId) ? null : prev;
            });
          }}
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
          onAddYear={() => setPlan((p) => addNextYear(p))}
        />
        <PlannerSidebar
          validation={validation}
          hasCustomBuckets={Boolean(plan.customBuckets)}
          onFocusModule={(semId, code) => {
            const slot = plan.semesters.find((s) => s.id === semId);
            if (slot) setHiddenYears((p) => ({ ...p, [slot.year]: false }));
            setHiddenSemesters((p) => ({ ...p, [semId]: false }));
            if (code) setSelectedKey(`${semId}-${code}`);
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
          onAdd={(mod, semId) => {
            setPlan((p) =>
              addModuleToSemester(
                { ...p, customModules: { ...p.customModules, [mod.moduleCode]: mod } },
                semId,
                mod.moduleCode,
              ),
            );
            setSelectedKey(`${semId}-${mod.moduleCode}`);
          }}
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

