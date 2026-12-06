import { matchModulePattern, stripGradeSuffix } from './prereq';
import type { ModuleInfo } from './types';

const MODULE_CODE_REGEX = /(?<![A-Z0-9])[A-Z]{2,4}\d{4}[A-Z]{0,3}%?(?![A-Z0-9%])/g;

export function extractModuleCodesFromText(text: string | undefined, excludeCode?: string): string[] {
  if (!text) return [];
  const normalizedExclude = excludeCode?.trim().toUpperCase();
  const matches = text.toUpperCase().match(MODULE_CODE_REGEX) ?? [];
  const unique = new Set<string>();
  for (const raw of matches) {
    const { code } = stripGradeSuffix(raw);
    if (code && code !== normalizedExclude) {
      unique.add(code);
    }
  }
  return Array.from(unique);
}

export function extractPrecludedCodes(mod: Pick<ModuleInfo, 'moduleCode' | 'preclusionRule' | 'preclusion'>): string[] {
  const source = mod.preclusionRule?.trim() ? mod.preclusionRule : mod.preclusion;
  return extractModuleCodesFromText(source, mod.moduleCode);
}

export function findPreclusionConflicts(
  mod: Pick<ModuleInfo, 'moduleCode' | 'preclusionRule' | 'preclusion'>,
  otherPlannedOrExemptCodes: Iterable<string>,
): string[] {
  const precludedPatterns = extractPrecludedCodes(mod);
  if (precludedPatterns.length === 0) return [];

  const conflicts = new Set<string>();
  const selfCode = mod.moduleCode.trim().toUpperCase();

  for (const candidate of otherPlannedOrExemptCodes) {
    const normalized = candidate.trim().toUpperCase();
    if (!normalized || normalized === selfCode) continue;
    if (precludedPatterns.some((pat) => matchModulePattern(normalized, pat))) {
      conflicts.add(normalized);
    }
  }

  return Array.from(conflicts).sort();
}
