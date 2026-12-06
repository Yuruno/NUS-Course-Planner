import { describe, expect, it } from 'vitest';
import {
  describeMissingPrereqs,
  evaluatePrereqTree,
  formatPrereqTree,
  matchModulePattern,
} from './prereq';
import type { PrereqTree } from './types';

describe('matchModulePattern', () => {
  it('matches exact module codes case-insensitively and ignores grade suffixes', () => {
    expect(matchModulePattern('CS1101S', 'cs1101s:D')).toBe(true);
    expect(matchModulePattern('CS1101S', 'CS1010')).toBe(false);
  });

  it('matches wildcard % prefixes and mid-pattern wildcards', () => {
    expect(matchModulePattern('CS1010S', 'CS1010%:D')).toBe(true);
    expect(matchModulePattern('CS2040S', 'CS1010%')).toBe(false);
    expect(matchModulePattern('CS2040S', 'CS%S')).toBe(true);
    expect(matchModulePattern('CS2040', 'CS%S')).toBe(false);
    expect(matchModulePattern('MA1521', '*')).toBe(true);
  });
});

describe('evaluatePrereqTree', () => {
  it('returns true when prereqTree is undefined', () => {
    expect(evaluatePrereqTree(undefined, new Set())).toBe(true);
  });

  it('evaluates nested and/or trees like CS2040S', () => {
    const cs2040sTree: PrereqTree = {
      and: [
        { or: ['CS1010:D', 'CS1101S:D', 'CS1010S:D'] },
        { or: ['CS1231S:D', 'CS1231:D', 'MA1100:D'] },
      ],
    };

    expect(evaluatePrereqTree(cs2040sTree, new Set(['CS1101S', 'CS1231S']))).toBe(true);
    expect(evaluatePrereqTree(cs2040sTree, new Set(['CS1101S']))).toBe(false);
    expect(evaluatePrereqTree(cs2040sTree, new Set(['CS1231S']))).toBe(false);
  });

  it('evaluates nOf trees accurately', () => {
    const tree: PrereqTree = {
      nOf: [2, ['CS2100:D', 'CS2105:D', 'CS2106:D']],
    };

    expect(evaluatePrereqTree(tree, new Set(['CS2100']))).toBe(false);
    expect(evaluatePrereqTree(tree, new Set(['CS2100', 'CS2106']))).toBe(true);
    expect(evaluatePrereqTree(tree, new Set(['CS2100', 'CS2105', 'CS2106']))).toBe(true);
  });

  it('supports wildcard prefix leaves', () => {
    const tree: PrereqTree = { and: ['CS1010%:D', 'MA15%:D'] };
    expect(evaluatePrereqTree(tree, new Set(['CS1010E', 'MA1521']))).toBe(true);
    expect(evaluatePrereqTree(tree, new Set(['CS1010E']))).toBe(false);
  });
});

describe('formatPrereqTree and describeMissingPrereqs', () => {
  it('formats nested trees cleanly and summarizes missing branches', () => {
    const tree: PrereqTree = {
      and: [
        { or: ['CS1101S:D', 'CS1010:D'] },
        { or: ['CS1231S:D', 'MA1100:C'] },
      ],
    };

    expect(formatPrereqTree(tree)).toBe('(CS1101S / CS1010) AND (CS1231S / MA1100 (C))');
    expect(describeMissingPrereqs(tree, new Set(['CS1101S']))).toBe(
      '1 of (CS1231S / MA1100 (C))',
    );
    expect(describeMissingPrereqs(tree, new Set(['CS1101S', 'CS1231S']))).toBe('');
  });

  it('indicates truncated count when nOf has more than 4 missing options', () => {
    const tree: PrereqTree = {
      nOf: [2, ['CS2100:D', 'CS2105:D', 'CS2106:D', 'CS2107:D', 'CS2108:D', 'CS2109S:D']],
    };
    expect(describeMissingPrereqs(tree, new Set())).toBe(
      '2 more of (CS2100, CS2105, CS2106, CS2107, +2 more)',
    );
  });
});
