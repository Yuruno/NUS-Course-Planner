import { evaluatePrereqTree } from './prereq';
import { extractModuleCodesFromText } from './preclusion';
import type { ModuleInfo, PrereqTree } from './types';

function splitTopLevelAnd(rule: string): string[] {
  return rule.split(/\bAND\b/i).map((part) => part.trim()).filter(Boolean);
}

/**
 * Parses NUSMods corequisiteRule or corequisite text into a PrereqTree.
 * Each clause separated by AND must be satisfied; codes within a clause act as OR options.
 */
export function parseCorequisiteTree(
  mod: Pick<ModuleInfo, 'moduleCode' | 'corequisiteRule' | 'corequisite'>,
): PrereqTree | undefined {
  const raw = mod.corequisiteRule?.trim() ? mod.corequisiteRule : mod.corequisite;
  if (!raw || !raw.trim()) return undefined;

  const clauses = splitTopLevelAnd(raw);
  const branchTrees: PrereqTree[] = [];

  for (const clause of clauses) {
    const codes = extractModuleCodesFromText(clause, mod.moduleCode);
    if (codes.length === 1) {
      branchTrees.push(codes[0]);
    } else if (codes.length > 1) {
      branchTrees.push({ or: codes });
    }
  }

  if (branchTrees.length === 0) return undefined;
  if (branchTrees.length === 1) return branchTrees[0];
  return { and: branchTrees };
}

export interface CorequisiteCheckResult {
  satisfied: boolean;
  requiredSummary: string;
  missing: string[];
}

export function checkCorequisites(
  mod: Pick<ModuleInfo, 'moduleCode' | 'corequisiteRule' | 'corequisite'>,
  sameOrPriorModules: Set<string>,
): CorequisiteCheckResult {
  const tree = parseCorequisiteTree(mod);
  if (!tree) {
    return { satisfied: true, requiredSummary: 'None', missing: [] };
  }

  const satisfied = evaluatePrereqTree(tree, sameOrPriorModules);
  if (satisfied) {
    return {
      satisfied: true,
      requiredSummary: formatSimpleTree(tree),
      missing: [],
    };
  }

  const missing: string[] = [];
  const collectMissing = (node: PrereqTree) => {
    if (typeof node === 'string') {
      if (!evaluatePrereqTree(node, sameOrPriorModules)) missing.push(node);
      return;
    }
    if ('and' in node) {
      for (const child of node.and) collectMissing(child);
      return;
    }
    if ('or' in node && !evaluatePrereqTree(node, sameOrPriorModules)) {
      missing.push(node.or.join(' / '));
    }
  };
  collectMissing(tree);

  return {
    satisfied: false,
    requiredSummary: formatSimpleTree(tree),
    missing,
  };
}

function formatSimpleTree(tree: PrereqTree): string {
  if (typeof tree === 'string') return tree;
  if ('and' in tree) return tree.and.map(formatSimpleTree).join(' AND ');
  if ('or' in tree) return tree.or.join(' / ');
  return 'None';
}
