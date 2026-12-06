export function parseAcadYearStart(acadYear: string): number | null {
  const match = acadYear.trim().match(/^(\d{4})[/-](\d{4})$/);
  if (!match) return null;
  const start = Number.parseInt(match[1], 10);
  const end = Number.parseInt(match[2], 10);
  if (end !== start + 1) return null;
  return start;
}

export function formatAcadYear(startYear: number, separator: '/' | '-' = '/'): string {
  return `${startYear}${separator}${startYear + 1}`;
}

export function toApiAcadYear(acadYear: string): string {
  const start = parseAcadYearStart(acadYear);
  if (start !== null) return formatAcadYear(start, '-');
  return acadYear.trim().replace('/', '-');
}

export function normalizeAcadYear(acadYear: string): string {
  const start = parseAcadYearStart(acadYear);
  if (start !== null) return formatAcadYear(start, '/');
  return acadYear.trim().replace('-', '/');
}

export function compareAcadYears(a: string, b: string): number {
  const startA = parseAcadYearStart(a);
  const startB = parseAcadYearStart(b);
  if (startA !== null && startB !== null) return startA - startB;
  return a.localeCompare(b);
}

/**
 * Computes the active NUS academic year in Singapore Time (UTC+8).
 * NUSMods publishes the upcoming AY around June, so June–December maps to YYYY/(YYYY+1)
 * and January–May maps to (YYYY-1)/YYYY.
 */
export function getCurrentAcadYear(now: Date = new Date()): string {
  const sgt = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const year = sgt.getUTCFullYear();
  const month = sgt.getUTCMonth() + 1; // 1..12
  const startYear = month >= 6 ? year : year - 1;
  return formatAcadYear(startYear, '/');
}

export function getAvailableAcadYears(now: Date = new Date(), pastCount = 4): string[] {
  const currentStart = parseAcadYearStart(getCurrentAcadYear(now)) ?? 2025;
  const years: string[] = [];
  for (let offset = 0; offset <= pastCount; offset += 1) {
    years.push(formatAcadYear(currentStart - offset, '/'));
  }
  return years;
}

/**
 * Resolves the academic year for a 1-based study year given the student's matriculation cohort.
 * Clamps future years to `maxAcadYear` (the latest published NUSMods AY).
 */
export function resolveSemesterAcadYear(
  cohortYear: string,
  studyYear: number,
  maxAcadYear: string,
): string {
  const cohortStart = parseAcadYearStart(cohortYear);
  const maxStart = parseAcadYearStart(maxAcadYear);
  if (cohortStart === null) return normalizeAcadYear(maxAcadYear);
  const targetStart = cohortStart + Math.max(0, studyYear - 1);
  if (maxStart !== null && targetStart > maxStart) {
    return formatAcadYear(maxStart, '/');
  }
  return formatAcadYear(targetStart, '/');
}

export function getCatalogKey(acadYear: string, moduleCode: string): string {
  return `${toApiAcadYear(acadYear)}:${moduleCode.trim().toUpperCase()}`;
}
