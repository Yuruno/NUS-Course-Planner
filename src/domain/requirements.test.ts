import { describe, expect, it } from 'vitest';
import { evaluateRequirements, extractModuleLevel } from './requirements';
import type { RequirementBucket } from './types';

describe('extractModuleLevel', () => {
  it('extracts level from standard NUS module codes', () => {
    expect(extractModuleLevel('CS1101S')).toBe(1000);
    expect(extractModuleLevel('CS3230')).toBe(3000);
    expect(extractModuleLevel('DSA4212')).toBe(4000);
  });
});

describe('evaluateRequirements', () => {
  const buckets: RequirementBucket[] = [
    { id: 'core', name: 'Core', targetMcs: 8, patterns: ['CS1101S', 'CS2040S'] },
    { id: 'depth', name: 'Depth', targetMcs: 4, patterns: ['CS3%'], minLevel: 3000 },
    { id: 'ue', name: 'UE', targetMcs: 8, patterns: ['*'] },
  ];

  it('assigns modules to specific buckets and spills extra modules to UE', () => {
    const progress = evaluateRequirements(buckets, [
      { moduleCode: 'CS1101S', mcs: 4 },
      { moduleCode: 'CS2040S', mcs: 4 },
      { moduleCode: 'CS3230', mcs: 4 },
      { moduleCode: 'CS3243', mcs: 4 }, // spills to UE once Depth (4 MCs) is full
      { moduleCode: 'LAJ1201', mcs: 4 },
    ]);

    expect(progress[0]).toMatchObject({ completedMcs: 8, satisfied: true, matchedModules: ['CS1101S', 'CS2040S'] });
    expect(progress[1]).toMatchObject({ completedMcs: 4, satisfied: true, matchedModules: ['CS3230'] });
    expect(progress[2]).toMatchObject({ completedMcs: 8, satisfied: true, matchedModules: ['CS3243', 'LAJ1201'] });
  });

  it('deduplicates repeated module codes when counting requirements', () => {
    const progress = evaluateRequirements(buckets, [
      { moduleCode: 'CS1101S', mcs: 4 },
      { moduleCode: 'CS1101S', mcs: 4 },
    ]);

    expect(progress[0].completedMcs).toBe(4);
  });

  it('fills multiple wildcard buckets sequentially up to targetMcs', () => {
    const multiWildcard: RequirementBucket[] = [
      { id: 'ue1', name: 'UE 1', targetMcs: 4, patterns: ['*'] },
      { id: 'ue2', name: 'UE 2', targetMcs: 4, patterns: ['*'] },
    ];
    const progress = evaluateRequirements(multiWildcard, [
      { moduleCode: 'LAJ1201', mcs: 4 },
      { moduleCode: 'LAC1201', mcs: 4 },
      { moduleCode: 'LAT1201', mcs: 4 },
    ]);
    expect(progress[0]).toMatchObject({ completedMcs: 8, matchedModules: ['LAJ1201', 'LAT1201'] });
    expect(progress[1]).toMatchObject({ completedMcs: 4, matchedModules: ['LAC1201'] });
  });
});
