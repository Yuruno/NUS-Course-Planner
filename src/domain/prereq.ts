import type { PrereqTree } from './types';

export function stripGradeSuffix(raw: string): { code: string; minGrade?: string } {
  const trimmed = raw.trim().toUpperCase();
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx === -1) {
    return { code: trimmed };
  }
  return {
    code: trimmed.slice(0, colonIdx),
    minGrade: trimmed.slice(colonIdx + 1) || undefined,
  };
}

export function matchModulePattern(moduleCode: string, pattern: string): boolean {
  const code = moduleCode.trim().toUpperCase();
  const pat = stripGradeSuffix(pattern).code;
  if (pat === '*') return true;
  if (pat.includes('%')) {
    const regexStr = `^${pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*')}$`;
    return new RegExp(regexStr).test(code);
  }
  return code === pat;
}

export function hasSatisfiedPattern(priorModules: Set<string>, rawPattern: string): boolean {
  const { code: pat } = stripGradeSuffix(rawPattern);
  if (!pat) return true;
  if (!pat.includes('%')) {
    return priorModules.has(pat);
  }
  for (const mod of priorModules) {
    if (matchModulePattern(mod, pat)) {
      return true;
    }
  }
  return false;
}

export function evaluatePrereqTree(
  tree: PrereqTree | undefined,
  priorModules: Set<string>,
): boolean {
  if (!tree) return true;

  if (typeof tree === 'string') {
    return hasSatisfiedPattern(priorModules, tree);
  }

  if ('and' in tree) {
    return tree.and.every((child) => evaluatePrereqTree(child, priorModules));
  }

  if ('or' in tree) {
    if (tree.or.length === 0) return true;
    return tree.or.some((child) => evaluatePrereqTree(child, priorModules));
  }

  if ('nOf' in tree) {
    const [requiredCount, children] = tree.nOf;
    if (requiredCount <= 0) return true;
    let satisfiedCount = 0;
    for (const child of children) {
      if (evaluatePrereqTree(child, priorModules)) {
        satisfiedCount += 1;
        if (satisfiedCount >= requiredCount) return true;
      }
    }
    return false;
  }

  return true;
}

export function formatPrereqTree(tree: PrereqTree | undefined): string {
  if (!tree) return 'None';

  if (typeof tree === 'string') {
    const { code, minGrade } = stripGradeSuffix(tree);
    const displayCode = code.endsWith('%') ? `${code.slice(0, -1)}*` : code;
    return minGrade && minGrade !== 'D' ? `${displayCode} (${minGrade})` : displayCode;
  }

  if ('and' in tree) {
    if (tree.and.length === 0) return 'None';
    return tree.and
      .map((child) => {
        const text = formatPrereqTree(child);
        return typeof child !== 'string' && ('or' in child || 'nOf' in child)
          ? `(${text})`
          : text;
      })
      .join(' AND ');
  }

  if ('or' in tree) {
    if (tree.or.length === 0) return 'None';
    return tree.or.map((child) => formatPrereqTree(child)).join(' / ');
  }

  if ('nOf' in tree) {
    const [count, children] = tree.nOf;
    return `At least ${count} of (${children.map((c) => formatPrereqTree(c)).join(', ')})`;
  }

  return 'None';
}

export function describeMissingPrereqs(
  tree: PrereqTree | undefined,
  priorModules: Set<string>,
): string {
  if (!tree || evaluatePrereqTree(tree, priorModules)) return '';

  if (typeof tree === 'string') {
    return formatPrereqTree(tree);
  }

  if ('and' in tree) {
    const missingParts = tree.and
      .filter((child) => !evaluatePrereqTree(child, priorModules))
      .map((child) => describeMissingPrereqs(child, priorModules));
    return missingParts.join(' AND ');
  }

  if ('or' in tree) {
    const options = tree.or.map((child) => formatPrereqTree(child));
    if (options.length <= 4) {
      return `1 of (${options.join(' / ')})`;
    }
    return `1 of (${options.slice(0, 4).join(' / ')} / +${options.length - 4} more)`;
  }

  if ('nOf' in tree) {
    const [requiredCount, children] = tree.nOf;
    const met = children.filter((c) => evaluatePrereqTree(c, priorModules)).length;
    const remaining = Math.max(0, requiredCount - met);
    const missingOptions = children
      .filter((c) => !evaluatePrereqTree(c, priorModules))
      .map((c) => formatPrereqTree(c));
    if (missingOptions.length <= 4) {
      return `${remaining} more of (${missingOptions.join(', ')})`;
    }
    return `${remaining} more of (${missingOptions.slice(0, 4).join(', ')}, +${missingOptions.length - 4} more)`;
  }

  return '';
}
