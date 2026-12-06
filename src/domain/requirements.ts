import { matchModulePattern } from './prereq';
import type { BucketProgress, RequirementBucket } from './types';

export function extractModuleLevel(moduleCode: string): number | null {
  const match = moduleCode.toUpperCase().match(/\d{4}/);
  if (!match) return null;
  const digit = Number.parseInt(match[0][0], 10);
  return Number.isFinite(digit) ? digit * 1000 : null;
}

export interface ModuleCreditEntry {
  moduleCode: string;
  mcs: number;
}

function matchesBucket(entry: ModuleCreditEntry, bucket: RequirementBucket): boolean {
  if (bucket.minLevel !== undefined) {
    const level = extractModuleLevel(entry.moduleCode);
    if (level === null || level < bucket.minLevel) return false;
  }
  return bucket.patterns.some((pat) => matchModulePattern(entry.moduleCode, pat));
}

export function evaluateRequirements(
  buckets: RequirementBucket[],
  entries: ModuleCreditEntry[],
): BucketProgress[] {
  const states = buckets.map((bucket) => ({
    bucket,
    completedMcs: 0,
    matchedModules: [] as string[],
    isWildcard: bucket.patterns.some((p) => p.trim() === '*'),
  }));

  const specificStates = states.filter((s) => !s.isWildcard);
  const wildcardStates = states.filter((s) => s.isWildcard);

  const seen = new Set<string>();
  const uniqueEntries: ModuleCreditEntry[] = [];
  for (const entry of entries) {
    const code = entry.moduleCode.trim().toUpperCase();
    if (!code || seen.has(code)) continue;
    seen.add(code);
    uniqueEntries.push({ moduleCode: code, mcs: entry.mcs });
  }

  for (const entry of uniqueEntries) {
    let assigned = false;

    // Prefer a matching specific bucket that has not yet met its targetMcs
    for (const state of specificStates) {
      if (state.completedMcs < state.bucket.targetMcs && matchesBucket(entry, state.bucket)) {
        state.completedMcs += entry.mcs;
        state.matchedModules.push(entry.moduleCode);
        assigned = true;
        break;
      }
    }

    // Spill over into wildcard (e.g. Unrestricted Electives) if available
    if (!assigned && wildcardStates.length > 0) {
      const targetWildcard =
        wildcardStates.find(
          (w) => w.completedMcs < w.bucket.targetMcs && matchesBucket(entry, w.bucket),
        ) ??
        wildcardStates.find((w) => matchesBucket(entry, w.bucket));
      if (targetWildcard) {
        targetWildcard.completedMcs += entry.mcs;
        targetWildcard.matchedModules.push(entry.moduleCode);
        assigned = true;
      }
    }

    // If there is no wildcard bucket, still credit the first matching specific bucket
    if (!assigned) {
      for (const state of specificStates) {
        if (matchesBucket(entry, state.bucket)) {
          state.completedMcs += entry.mcs;
          state.matchedModules.push(entry.moduleCode);
          break;
        }
      }
    }
  }

  return states.map((state) => ({
    bucketId: state.bucket.id,
    name: state.bucket.name,
    completedMcs: state.completedMcs,
    targetMcs: state.bucket.targetMcs,
    matchedModules: state.matchedModules,
    satisfied: state.completedMcs >= state.bucket.targetMcs,
  }));
}
