import { compareAcadYears, getCurrentAcadYear, parseAcadYearStart } from './acadYear';
import type {
  CourseProgramme,
  PlanSettings,
  SemesterNumber,
  SemesterSlot,
  StudyPlan,
} from './types';

export const DEFAULT_PLAN_SETTINGS: PlanSettings = {
  minRegularMcs: 18,
  maxRegularMcs: 20,
  overloadThresholdMcs: 23,
};

export const COURSE_PROGRAMMES: CourseProgramme[] = [
  {
    id: 'cs-honours',
    name: 'BComp Computer Science (Honours)',
    totalTargetMcs: 160,
    effectiveFrom: '2024/2025',
    buckets: [
      {
        id: 'common',
        name: 'Common Curriculum',
        targetMcs: 40,
        patterns: ['GEA1000', 'GEC%', 'GEN%', 'GES%', 'GEX%', 'ES2660', 'IS1108', 'CS2101'],
      },
      {
        id: 'cs-foundation',
        name: 'CS Foundation',
        targetMcs: 36,
        patterns: [
          'CS1101S',
          'CS1231S',
          'CS2030S',
          'CS2040S',
          'CS2100',
          'CS2103T',
          'CS2106',
          'CS2109S',
          'CS3230',
        ],
      },
      {
        id: 'math-sci',
        name: 'Math & Sciences',
        targetMcs: 12,
        patterns: ['MA1521', 'MA1522', 'ST2334', 'MA1301'],
      },
      {
        id: 'cs-breadth-depth',
        name: 'CS Breadth & Depth',
        targetMcs: 32,
        patterns: ['CS3%', 'CS4%', 'CP3%', 'CP4%'],
      },
      {
        id: 'ue',
        name: 'Unrestricted Electives',
        targetMcs: 40,
        patterns: ['*'],
      },
    ],
    revisions: [
      {
        effectiveFrom: '2021/2022',
        buckets: [
          {
            id: 'common',
            name: 'University Level & Computing Ethics',
            targetMcs: 36,
            patterns: ['GEA1000', 'GEC%', 'GEN%', 'GES%', 'GEX%', 'ES2660', 'IS1103', 'IS1108', 'CS2101'],
          },
          {
            id: 'cs-foundation',
            name: 'CS Foundation',
            targetMcs: 32,
            patterns: [
              'CS1101S',
              'CS1231S',
              'CS2030S',
              'CS2040S',
              'CS2100',
              'CS2103T',
              'CS2106',
              'CS3230',
            ],
          },
          {
            id: 'math-sci',
            name: 'Math & Sciences',
            targetMcs: 16,
            patterns: ['MA1521', 'MA2001', 'ST2334', 'MA1301', 'PC%', 'LSM%', 'CM%'],
          },
          {
            id: 'cs-breadth-depth',
            name: 'CS Breadth & Depth',
            targetMcs: 36,
            patterns: ['CS2109S', 'CS3%', 'CS4%', 'CP3%', 'CP4%'],
          },
          {
            id: 'ue',
            name: 'Unrestricted Electives',
            targetMcs: 40,
            patterns: ['*'],
          },
        ],
      },
      {
        effectiveFrom: '2024/2025',
        buckets: [
          {
            id: 'common',
            name: 'Common Curriculum',
            targetMcs: 40,
            patterns: ['GEA1000', 'GEC%', 'GEN%', 'GES%', 'GEX%', 'ES2660', 'IS1108', 'CS2101'],
          },
          {
            id: 'cs-foundation',
            name: 'CS Foundation',
            targetMcs: 36,
            patterns: [
              'CS1101S',
              'CS1231S',
              'CS2030S',
              'CS2040S',
              'CS2100',
              'CS2103T',
              'CS2106',
              'CS2109S',
              'CS3230',
            ],
          },
          {
            id: 'math-sci',
            name: 'Math & Sciences',
            targetMcs: 12,
            patterns: ['MA1521', 'MA1522', 'ST2334', 'MA1301'],
          },
          {
            id: 'cs-breadth-depth',
            name: 'CS Breadth & Depth',
            targetMcs: 32,
            patterns: ['CS3%', 'CS4%', 'CP3%', 'CP4%'],
          },
          {
            id: 'ue',
            name: 'Unrestricted Electives',
            targetMcs: 40,
            patterns: ['*'],
          },
        ],
      },
    ],
  },
  {
    id: 'infosec-honours',
    name: 'BComp Information Security (Honours)',
    totalTargetMcs: 160,
    buckets: [
      {
        id: 'common',
        name: 'Common Curriculum',
        targetMcs: 40,
        patterns: ['GEA1000', 'GEC%', 'GEN%', 'GES%', 'GEX%', 'ES2660', 'IS1108', 'CS2101'],
      },
      {
        id: 'infosec-core',
        name: 'InfoSec Foundation & Core',
        targetMcs: 48,
        patterns: [
          'CS1101S',
          'CS1231S',
          'CS2040C',
          'CS2040S',
          'CS2100',
          'CS2105',
          'CS2106',
          'CS2107',
          'CS3235',
          'IFS%',
        ],
      },
      {
        id: 'math',
        name: 'Mathematics',
        targetMcs: 12,
        patterns: ['MA1521', 'MA1522', 'ST2334'],
      },
      {
        id: 'electives',
        name: 'Programme Electives',
        targetMcs: 20,
        patterns: ['CS3%', 'CS4%', 'IS3%', 'IS4%'],
      },
      {
        id: 'ue',
        name: 'Unrestricted Electives',
        targetMcs: 40,
        patterns: ['*'],
      },
    ],
  },
  {
    id: 'ceg-honours',
    name: 'BEng Computer Engineering (Honours)',
    totalTargetMcs: 160,
    buckets: [
      {
        id: 'common',
        name: 'Common Curriculum',
        targetMcs: 60,
        patterns: ['GEA1000', 'GEC%', 'GEN%', 'GES%', 'GEX%', 'DTK1234', 'EG1311', 'IE2141', 'EE2211'],
      },
      {
        id: 'ceg-core',
        name: 'CEG Major Core',
        targetMcs: 60,
        patterns: ['CG1111A', 'CG2111A', 'CG2023', 'CG2027', 'CG2028', 'CG2271', 'CG3207', 'CG4002', 'CS1010', 'CS1231', 'CS2040C', 'CS2107', 'EE2026', 'EE4204', 'MA1511', 'MA1512', 'MA1508E'],
      },
      {
        id: 'ue',
        name: 'Unrestricted Electives',
        targetMcs: 40,
        patterns: ['*'],
      },
    ],
  },
  {
    id: 'dsa-honours',
    name: 'BSc Data Science and Analytics (Honours)',
    totalTargetMcs: 160,
    buckets: [
      {
        id: 'common',
        name: 'CHS Common Curriculum',
        targetMcs: 52,
        patterns: ['GEA1000', 'DTK1234', 'HSI%', 'HSS%', 'HSA%', 'GEI%', 'GEC%', 'GEN%', 'GES%'],
      },
      {
        id: 'dsa-core',
        name: 'DSA Major Requirements',
        targetMcs: 60,
        patterns: ['CS1010S', 'CS2040', 'DSA1101', 'DSA2101', 'DSA2102', 'DSA3101', 'DSA3102', 'DSA4%', 'MA2001', 'MA2002', 'ST2131', 'ST2132', 'ST3131'],
      },
      {
        id: 'ue',
        name: 'Unrestricted Electives',
        targetMcs: 48,
        patterns: ['*'],
      },
    ],
  },
  {
    id: 'custom',
    name: 'Custom Course Plan',
    totalTargetMcs: 160,
    buckets: [
      { id: 'core', name: 'Major Core', targetMcs: 80, patterns: [] },
      { id: 'common', name: 'Common / GE', targetMcs: 40, patterns: ['GE%'] },
      { id: 'ue', name: 'Unrestricted Electives', targetMcs: 40, patterns: ['*'] },
    ],
  },
];

export function formatSemesterLabel(year: number, semester: SemesterNumber): string {
  if (semester === 1) return `Year ${year} · Semester 1`;
  if (semester === 2) return `Year ${year} · Semester 2`;
  if (semester === 3) return `Year ${year} · Special Term I`;
  return `Year ${year} · Special Term II`;
}

export function makeSemesterId(year: number, semester: SemesterNumber): string {
  return semester <= 2 ? `Y${year}S${semester}` : `Y${year}ST${semester - 2}`;
}

export function createDefaultSemesters(yearsCount = 4): SemesterSlot[] {
  const slots: SemesterSlot[] = [];
  for (let y = 1; y <= yearsCount; y += 1) {
    slots.push({
      id: makeSemesterId(y, 1),
      year: y,
      semester: 1,
      label: formatSemesterLabel(y, 1),
      moduleCodes: [],
    });
    slots.push({
      id: makeSemesterId(y, 2),
      year: y,
      semester: 2,
      label: formatSemesterLabel(y, 2),
      moduleCodes: [],
    });
  }
  return slots;
}

export function createStarterPlan(
  acadYear = getCurrentAcadYear(),
  cohortYear = acadYear,
): StudyPlan {
  const semesters = createDefaultSemesters(4);
  semesters[0].moduleCodes = ['CS1101S', 'CS1231S', 'MA1521', 'GEA1000'];
  semesters[1].moduleCodes = ['CS2030S', 'CS2040S', 'MA1522', 'ES2660'];
  semesters[2].moduleCodes = ['CS2100', 'CS2103T', 'CS2101', 'ST2334', 'IS1108'];
  semesters[3].moduleCodes = ['CS2106', 'CS2109S', 'CS3230'];

  return {
    version: 2,
    cohortYear,
    acadYear,
    programmeId: 'cs-honours',
    exemptions: ['MA1301'],
    semesters,
    customModules: {},
    settings: { ...DEFAULT_PLAN_SETTINGS },
  };
}

export function getProgrammeById(id: string): CourseProgramme {
  return COURSE_PROGRAMMES.find((p) => p.id === id) ?? COURSE_PROGRAMMES[0];
}

export function getProgrammeForCohort(id: string, cohortYear?: string): CourseProgramme {
  const programme = getProgrammeById(id);
  const revisions = programme.revisions;
  if (!revisions || revisions.length === 0) {
    return programme;
  }

  const sorted = [...revisions].sort((a, b) => compareAcadYears(a.effectiveFrom, b.effectiveFrom));
  let chosen = sorted[sorted.length - 1];

  if (cohortYear && parseAcadYearStart(cohortYear) !== null) {
    const matching = sorted.filter((rev) => compareAcadYears(rev.effectiveFrom, cohortYear) <= 0);
    chosen = matching.length > 0 ? matching[matching.length - 1] : sorted[0];
  }

  return {
    ...programme,
    effectiveFrom: chosen.effectiveFrom,
    totalTargetMcs: chosen.totalTargetMcs ?? programme.totalTargetMcs,
    buckets: chosen.buckets,
  };
}
