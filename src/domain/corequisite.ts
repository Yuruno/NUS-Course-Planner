import { evaluatePrereqTree, formatPrereqTree } from './prereq';
import { extractModuleCodesFromText } from './preclusion';
import type { ModuleInfo, PrereqTree } from './types';

function stripOuterParens(input: string): string {
  let s = input.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0;
    let enclosesAll = true;
    for (let i = 0; i < s.length; i += 1) {
      if (s[i] === '(') depth += 1;
      else if (s[i] === ')') {
        depth -= 1;
        if (depth === 0 && i < s.length - 1) {
          enclosesAll = false;
          break;
        }
      }
    }
    if (!enclosesAll || depth !== 0) break;
    s = s.slice(1, -1).trim();
  }
  return s;
}

function splitTopLevelOperator(rule: string, operator: 'AND' | 'OR'): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  const upper = rule.toUpperCase();
  const opLen = operator.length;

  for (let i = 0; i < rule.length; i += 1) {
    const ch = rule[i];
    if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0 && upper.startsWith(operator, i)) {
      const before = i === 0 ? ' ' : rule[i - 1];
      const after = i + opLen >= rule.length ? ' ' : rule[i + opLen];
      if (!/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after)) {
        const segment = rule.slice(start, i).trim();
        if (segment) parts.push(segment);
        i += opLen - 1;
        start = i + 1;
      }
    }
  }

  const tail = rule.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function parseCorequisiteExpr(expr: string, excludeCode: string): PrereqTree | undefined {
  const trimmed = stripOuterParens(expr);
  if (!trimmed) return undefined;

  const orParts = splitTopLevelOperator(trimmed, 'OR');
  if (orParts.length > 1) {
    const branches = orParts
      .map((part) => parseCorequisiteExpr(part, excludeCode))
      .filter((b): b is PrereqTree => b !== undefined);
    if (branches.length === 0) return undefined;
    if (branches.length === 1) return branches[0];
    return { or: branches };
  }

  const andParts = splitTopLevelOperator(trimmed, 'AND');
  if (andParts.length > 1) {
    const branches = andParts
      .map((part) => parseCorequisiteExpr(part, excludeCode))
      .filter((b): b is PrereqTree => b !== undefined);
    if (branches.length === 0) return undefined;
    if (branches.length === 1) return branches[0];
    return { and: branches };
  }

  const codes = extractModuleCodesFromText(trimmed, excludeCode);
  if (codes.length === 0) return undefined;
  if (codes.length === 1) return codes[0];
  return { or: codes };
}

/**
 * Parses NUSMods corequisiteRule or corequisite text into a PrereqTree,
 * respecting parentheses and OR/AND precedence.
 */
export function parseCorequisiteTree(
  mod: Pick<ModuleInfo, 'moduleCode' | 'corequisiteRule' | 'corequisite'>,
): PrereqTree | undefined {
  const raw = mod.corequisiteRule?.trim() ? mod.corequisiteRule : mod.corequisite;
  if (!raw || !raw.trim()) return undefined;
  return parseCorequisiteExpr(raw, mod.moduleCode);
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
  const requiredSummary = formatPrereqTree(tree);
  if (satisfied) {
    return {
      satisfied: true,
      requiredSummary,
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
      missing.push(formatPrereqTree(node));
    }
  };
  collectMissing(tree);

  return {
    satisfied: false,
    requiredSummary,
    missing,
  };
}
