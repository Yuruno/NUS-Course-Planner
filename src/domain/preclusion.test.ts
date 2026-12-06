import { describe, expect, it } from 'vitest';
import { extractPrecludedCodes, findPreclusionConflicts } from './preclusion';

describe('extractPrecludedCodes', () => {
  it('extracts precluded codes from NUSMods preclusionRule', () => {
    const codes = extractPrecludedCodes({
      moduleCode: 'CS2040S',
      preclusionRule:
        'PROGRAM_TYPES IF_IN Undergraduate Degree THEN (COURSES (1) CS1020:D, CS2020:D, CS2040:D, CS2040C:D)',
      preclusion: 'ignored when rule is present',
    });

    expect(codes).toEqual(['CS1020', 'CS2020', 'CS2040', 'CS2040C']);
  });

  it('falls back to plain preclusion text when preclusionRule is absent', () => {
    const codes = extractPrecludedCodes({
      moduleCode: 'CS1101S',
      preclusion: 'CS1010/CS1010E/CS1010S/CS1010X',
    });

    expect(codes).toEqual(['CS1010', 'CS1010E', 'CS1010S', 'CS1010X']);
  });

  it('excludes self moduleCode if mentioned in preclusion text', () => {
    const codes = extractPrecludedCodes({
      moduleCode: 'CS2040',
      preclusion: 'CS2040 or CS2040S',
    });

    expect(codes).toEqual(['CS2040S']);
  });
});

describe('findPreclusionConflicts', () => {
  it('detects conflicts across planned modules and exemptions', () => {
    const conflicts = findPreclusionConflicts(
      {
        moduleCode: 'CS2040S',
        preclusion: 'CS2040/CS2040C/CS1020%',
      },
      ['CS1101S', 'CS2040', 'CS1020E', 'CS2040S'],
    );

    expect(conflicts).toEqual(['CS1020E', 'CS2040']);
  });

  it('returns empty array when no preclusion matches', () => {
    const conflicts = findPreclusionConflicts(
      { moduleCode: 'CS2040S', preclusion: 'CS2040/CS2040C' },
      ['CS1101S', 'CS1231S', 'CS2030S'],
    );

    expect(conflicts).toEqual([]);
  });
});
