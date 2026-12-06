import { describe, expect, it } from 'vitest';
import { checkCorequisites, parseCorequisiteTree } from './corequisite';

describe('parseCorequisiteTree', () => {
  it('returns undefined when no corequisite exists', () => {
    expect(parseCorequisiteTree({ moduleCode: 'CS1101S' })).toBeUndefined();
  });

  it('parses single and multiple AND/OR corequisite clauses', () => {
    expect(
      parseCorequisiteTree({
        moduleCode: 'CS2101',
        corequisiteRule: 'COURSES (1) CS2103T:D',
      }),
    ).toBe('CS2103T');

    expect(
      parseCorequisiteTree({
        moduleCode: 'CG2027',
        corequisite: 'CG2023/EE2023 AND MA1508E',
      }),
    ).toEqual({
      and: [{ or: ['CG2023', 'EE2023'] }, 'MA1508E'],
    });
  });

  it('respects parentheses and OR precedence over AND', () => {
    const tree = parseCorequisiteTree({
      moduleCode: 'CS3216',
      corequisite: '(CS2101 AND CS2103T) OR CS2113T',
    });
    expect(tree).toEqual({
      or: [{ and: ['CS2101', 'CS2103T'] }, 'CS2113T'],
    });

    expect(
      checkCorequisites(
        { moduleCode: 'CS3216', corequisite: '(CS2101 AND CS2103T) OR CS2113T' },
        new Set(['CS2113T']),
      ).satisfied,
    ).toBe(true);
    expect(
      checkCorequisites(
        { moduleCode: 'CS3216', corequisite: '(CS2101 AND CS2103T) OR CS2113T' },
        new Set(['CS2101']),
      ).satisfied,
    ).toBe(false);
  });
});

describe('checkCorequisites', () => {
  it('passes when corequisite is taken in same or earlier semester', () => {
    const result = checkCorequisites(
      { moduleCode: 'CS2101', corequisiteRule: 'COURSES (1) CS2103T:D' },
      new Set(['CS2101', 'CS2103T']),
    );
    expect(result.satisfied).toBe(true);
    expect(result.missing).toEqual([]);
  });

  it('fails when corequisite is missing or only scheduled later', () => {
    const result = checkCorequisites(
      { moduleCode: 'CS2101', corequisite: 'CS2103T' },
      new Set(['CS2101', 'CS2040S']),
    );
    expect(result.satisfied).toBe(false);
    expect(result.missing).toEqual(['CS2103T']);
  });
});
