import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function getSingaporeDateKey(now = new Date()) {
  const sgtMs = now.getTime() + 8 * 60 * 60 * 1000;
  return new Date(sgtMs).toISOString().slice(0, 10);
}

export function getCurrentApiAcadYear(now = new Date()) {
  const sgt = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const year = sgt.getUTCFullYear();
  const month = sgt.getUTCMonth() + 1;
  const startYear = month >= 6 ? year : year - 1;
  return `${startYear}-${startYear + 1}`;
}

export function getDefaultSyncYears(now = new Date()) {
  return [getCurrentApiAcadYear(now)];
}

export function getModulePrefix(moduleCode) {
  const match = String(moduleCode ?? '').trim().toUpperCase().match(/^[A-Z]+/);
  return match ? match[0] : 'OTHER';
}

export function compactModuleRecord(raw) {
  const semesterData = Array.isArray(raw.semesterData)
    ? raw.semesterData
        .map((s) => {
          const sem = Number(s?.semester);
          if (![1, 2, 3, 4].includes(sem)) return null;
          const entry = { semester: sem };
          if (typeof s.examDate === 'string') entry.examDate = s.examDate;
          if (typeof s.examDuration === 'number') entry.examDuration = s.examDuration;
          return entry;
        })
        .filter(Boolean)
    : [];

  const compact = {
    moduleCode: String(raw.moduleCode ?? '').toUpperCase(),
    title: String(raw.title ?? ''),
    moduleCredit: String(raw.moduleCredit ?? '4'),
    semesterData,
  };

  for (const field of [
    'department',
    'faculty',
    'description',
    'prerequisite',
    'prerequisiteRule',
    'preclusion',
    'preclusionRule',
    'corequisite',
    'corequisiteRule',
    'prereqTree',
    'fulfillRequirements',
    'workload',
    'attributes',
  ]) {
    if (raw[field] !== undefined && raw[field] !== null && raw[field] !== '') {
      compact[field] = raw[field];
    }
  }

  return compact;
}

export function buildSnapshotFiles(rawModules, acadYear, fetchedDate) {
  const moduleList = [];
  const prefixes = {};

  for (const raw of rawModules) {
    const compact = compactModuleRecord(raw);
    if (!compact.moduleCode) continue;

    moduleList.push({
      moduleCode: compact.moduleCode,
      title: compact.title,
      semesters: compact.semesterData.map((s) => s.semester),
    });

    const prefix = getModulePrefix(compact.moduleCode);
    if (!prefixes[prefix]) prefixes[prefix] = {};
    prefixes[prefix][compact.moduleCode] = compact;
  }

  moduleList.sort((a, b) => a.moduleCode.localeCompare(b.moduleCode));

  const manifest = {
    acadYear,
    fetchedDate,
    moduleCount: moduleList.length,
    prefixCount: Object.keys(prefixes).length,
  };

  return { manifest, moduleList, prefixes };
}

export async function syncAcademicYear(acadYear, options = {}) {
  const outRoot = options.outRoot ?? join(process.cwd(), 'public', 'data');
  const today = options.today ?? getSingaporeDateKey();
  const force = Boolean(options.force);
  const fetchFn = options.fetchImpl ?? fetch;

  const yearDir = join(outRoot, acadYear);
  const manifestPath = join(yearDir, 'manifest.json');

  if (!force && existsSync(manifestPath)) {
    try {
      const existing = JSON.parse(readFileSync(manifestPath, 'utf8'));
      if (existing?.fetchedDate === today) {
        return { skipped: true, acadYear, fetchedDate: today, reason: 'already-synced-today' };
      }
    } catch {
      // proceed to refresh if manifest is invalid
    }
  }

  const url = `https://api.nusmods.com/v2/${acadYear}/moduleInfo.json`;
  const res = await fetchFn(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`);
  }

  const rawModules = await res.json();
  const { manifest, moduleList, prefixes } = buildSnapshotFiles(rawModules, acadYear, today);

  const prefixesDir = join(yearDir, 'prefixes');
  mkdirSync(prefixesDir, { recursive: true });

  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(join(yearDir, 'moduleList.json'), JSON.stringify(moduleList));

  for (const [prefix, map] of Object.entries(prefixes)) {
    writeFileSync(join(prefixesDir, `${prefix}.json`), JSON.stringify(map));
  }

  return { skipped: false, acadYear, fetchedDate: today, moduleCount: manifest.moduleCount };
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const years = args.filter((a) => !a.startsWith('--'));
  const targetYears = years.length > 0 ? years : getDefaultSyncYears();

  for (const year of targetYears) {
    const result = await syncAcademicYear(year, { force });
    console.log(JSON.stringify(result));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
