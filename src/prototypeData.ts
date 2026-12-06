export type ModuleStatus = 'ok' | 'warn' | 'error';

export interface PrototypeModule {
  code: string;
  title: string;
  mcs: number;
  status: ModuleStatus;
  statusLabel: string;
  tags: string[];
  workload: string;
  prereqSummary: string;
  preclusionSummary: string;
  examInfo: string;
  unlocks: string[];
}

export interface PrototypeSemester {
  id: string;
  year: number;
  label: string;
  weeklyHours: number;
  mcWarning?: string;
  modules: PrototypeModule[];
}

export interface PrototypeIssue {
  id: string;
  severity: 'error' | 'warn';
  moduleCode?: string;
  title: string;
  detail: string;
}

export interface PrototypeRequirement {
  name: string;
  completedMcs: number;
  targetMcs: number;
}

export const SAMPLE_SEARCH_MODULES: Array<{ code: string; title: string; mcs: number; sem: string }> = [
  { code: 'CS1101S', title: 'Programming Methodology', mcs: 4, sem: 'Sem 1' },
  { code: 'CS1231S', title: 'Discrete Structures', mcs: 4, sem: 'Sem 1' },
  { code: 'CS2030S', title: 'Programming Methodology II', mcs: 4, sem: 'Sem 1, 2' },
  { code: 'CS2040S', title: 'Data Structures and Algorithms', mcs: 4, sem: 'Sem 1, 2' },
  { code: 'CS2100', title: 'Computer Organisation', mcs: 4, sem: 'Sem 1, 2' },
  { code: 'CS2103T', title: 'Software Engineering', mcs: 4, sem: 'Sem 1, 2' },
  { code: 'CS3230', title: 'Design and Analysis of Algorithms', mcs: 4, sem: 'Sem 1, 2' },
  { code: 'MA1521', title: 'Calculus for Computing', mcs: 4, sem: 'Sem 1, 2' },
  { code: 'ST2334', title: 'Probability and Statistics', mcs: 4, sem: 'Sem 1, 2' },
  { code: 'GEA1000', title: 'Quantitative Reasoning with Data', mcs: 4, sem: 'Sem 1, 2' },
];

export const PROTOTYPE_ISSUES: PrototypeIssue[] = [
  {
    id: 'iss-1',
    severity: 'error',
    moduleCode: 'CS2040',
    title: 'Preclusion conflict: CS2040 & CS2040S',
    detail: 'CS2040 (Y2S1) is precluded by CS2040S (Y1S2). Remove one of them.',
  },
  {
    id: 'iss-2',
    severity: 'error',
    moduleCode: 'CS3244',
    title: 'Missing prerequisite for CS3244',
    detail: 'Requires CS2109S (or equivalent) completed before Y2S2.',
  },
  {
    id: 'iss-3',
    severity: 'warn',
    moduleCode: 'CS3243',
    title: 'Semester offering mismatch: CS3243',
    detail: 'NUSMods indicates CS3243 is typically offered in Semester 1, not Semester 2.',
  },
  {
    id: 'iss-4',
    severity: 'warn',
    title: 'Y2S1 MC Overload (24 MCs) & Y2S2 Underload (12 MCs)',
    detail: 'Recommended load is 18–20 MCs per regular semester.',
  },
];

export const PROTOTYPE_REQUIREMENTS: PrototypeRequirement[] = [
  { name: 'Common Curriculum', completedMcs: 12, targetMcs: 40 },
  { name: 'CS Foundation', completedMcs: 36, targetMcs: 36 },
  { name: 'CS Breadth & Depth', completedMcs: 12, targetMcs: 32 },
  { name: 'Math & Sciences', completedMcs: 12, targetMcs: 12 },
  { name: 'Unrestricted Electives', completedMcs: 0, targetMcs: 40 },
];


export const PROTOTYPE_SEMESTERS: PrototypeSemester[] = [
  {
    id: 'Y1S1',
    year: 1,
    label: 'Year 1 · Semester 1',
    weeklyHours: 20,
    modules: [
      {
        code: 'CS1101S',
        title: 'Programming Methodology',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Core', 'S/U', 'Sem 1'],
        workload: '2-1-2-3-2 (10 hrs/wk)',
        prereqSummary: 'None',
        preclusionSummary: 'CS1010 / CS1010E / CS1010J / CS1010S / CS1010X',
        examInfo: '27 Nov · 120 mins',
        unlocks: ['CS2030S', 'CS2040S', 'CS2100'],
      },
      {
        code: 'CS1231S',
        title: 'Discrete Structures',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Core', 'S/U', 'Sem 1'],
        workload: '3-1-0-0-6 (10 hrs/wk)',
        prereqSummary: 'A-Level H2 Math / MA1301 (Exempted)',
        preclusionSummary: 'CS1231 / MA1100',
        examInfo: '25 Nov · 120 mins',
        unlocks: ['CS2040S', 'CS2100', 'CS3230'],
      },
      {
        code: 'MA1521',
        title: 'Calculus for Computing',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Foundation', 'S/U'],
        workload: '3-1-0-0-6 (10 hrs/wk)',
        prereqSummary: 'MA1301 (Exempted)',
        preclusionSummary: 'MA1505 / MA1511 / MA2002',
        examInfo: '01 Dec · 120 mins',
        unlocks: ['ST2334', 'CS3244'],
      },
      {
        code: 'GEA1000',
        title: 'Quantitative Reasoning with Data',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Common', 'S/U'],
        workload: '2-1-0-3-4 (10 hrs/wk)',
        prereqSummary: 'None',
        preclusionSummary: 'BT1101 / DSA1101 / ST1131',
        examInfo: 'No Exam',
        unlocks: [],
      },
    ],
  },
  {
    id: 'Y1S2',
    year: 1,
    label: 'Year 1 · Semester 2',
    weeklyHours: 22,
    modules: [
      {
        code: 'CS2030S',
        title: 'Programming Methodology II',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Core', 'Sem 1 & 2'],
        workload: '2-1-2-2-3 (10 hrs/wk)',
        prereqSummary: 'CS1101S (Y1S1)',
        preclusionSummary: 'CS2030 / CS2113',
        examInfo: '28 Apr · 120 mins',
        unlocks: ['CS2103T', 'CS2109S'],
      },
      {
        code: 'CS2040S',
        title: 'Data Structures and Algorithms',
        mcs: 4,
        status: 'error',
        statusLabel: 'Preclusion',
        tags: ['Core', 'Sem 1 & 2'],
        workload: '3-0-1-3-3 (10 hrs/wk)',
        prereqSummary: 'CS1101S (Y1S1) AND CS1231S (Y1S1)',
        preclusionSummary: 'Conflict: CS2040 also planned in Y2S1',
        examInfo: '25 Apr · 120 mins',
        unlocks: ['CS3230', 'CS2103T', 'CS2105', 'CS2109S'],
      },
      {
        code: 'MA1522',
        title: 'Linear Algebra for Computing',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Foundation', 'S/U'],
        workload: '3-1-0-0-6 (10 hrs/wk)',
        prereqSummary: 'None',
        preclusionSummary: 'MA1101R / MA2001',
        examInfo: '30 Apr · 120 mins',
        unlocks: ['CS3241', 'CS3244'],
      },
      {
        code: 'ES2660',
        title: 'Communicating in the Information Age',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Common', 'No Exam'],
        workload: '0-4-0-3-3 (10 hrs/wk)',
        prereqSummary: 'None',
        preclusionSummary: 'ES1601 / ES2002',
        examInfo: 'No Exam',
        unlocks: [],
      },
    ],
  },
  {
    id: 'Y2S1',
    year: 2,
    label: 'Year 2 · Semester 1',
    weeklyHours: 24,
    mcWarning: 'Overload (24 MCs)',
    modules: [
      {
        code: 'CS2100',
        title: 'Computer Organisation',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Core', 'Sem 1 & 2'],
        workload: '2-1-1-0-6 (10 hrs/wk)',
        prereqSummary: 'CS1101S (Y1S1)',
        preclusionSummary: 'CG2028 / EE2028',
        examInfo: '24 Nov · 120 mins',
        unlocks: ['CS2106'],
      },
      {
        code: 'CS2103T',
        title: 'Software Engineering',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Core', 'Project'],
        workload: '2-1-0-5-2 (10 hrs/wk)',
        prereqSummary: 'CS2030S & CS2040S (Y1S2)',
        preclusionSummary: 'CS2103 / CS2113T',
        examInfo: '29 Nov · 120 mins',
        unlocks: ['CS3203'],
      },
      {
        code: 'CS2040',
        title: 'Data Structures and Algorithms',
        mcs: 4,
        status: 'error',
        statusLabel: 'Preclusion',
        tags: ['Precluded'],
        workload: '2-1-1-3-3 (10 hrs/wk)',
        prereqSummary: 'CS1101S (Y1S1)',
        preclusionSummary: 'Precluded by CS2040S in Y1S2',
        examInfo: '26 Nov · 120 mins',
        unlocks: ['CS3230'],
      },
      {
        code: 'ST2334',
        title: 'Probability and Statistics',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Foundation'],
        workload: '3-1-0-0-6 (10 hrs/wk)',
        prereqSummary: 'MA1521 (Y1S1)',
        preclusionSummary: 'ST1131 / ST2131',
        examInfo: '02 Dec · 120 mins',
        unlocks: ['CS3244'],
      },
      {
        code: 'CS2101',
        title: 'Effective Communication for Computing Professionals',
        mcs: 4,
        status: 'warn',
        statusLabel: 'Coreq Note',
        tags: ['Core', 'Pair w/ CS2103T'],
        workload: '0-4-0-3-3 (10 hrs/wk)',
        prereqSummary: 'ES2660 (Y1S2)',
        preclusionSummary: 'CS2101R',
        examInfo: 'No Exam',
        unlocks: [],
      },
      {
        code: 'IS1108',
        title: 'Digital Ethics and Data Privacy',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Common'],
        workload: '2-1-0-3-4 (10 hrs/wk)',
        prereqSummary: 'None',
        preclusionSummary: 'None',
        examInfo: 'No Exam',
        unlocks: [],
      },
    ],
  },
  {
    id: 'Y2S2',
    year: 2,
    label: 'Year 2 · Semester 2',
    weeklyHours: 16,
    mcWarning: 'Underload (12 MCs)',
    modules: [
      {
        code: 'CS3244',
        title: 'Machine Learning',
        mcs: 4,
        status: 'error',
        statusLabel: 'Prereq',
        tags: ['Focus Area'],
        workload: '2-1-0-3-4 (10 hrs/wk)',
        prereqSummary: 'Missing CS2109S (not yet planned)',
        preclusionSummary: 'BT4012 / DSA4212',
        examInfo: '27 Apr · 120 mins',
        unlocks: ['CS4248'],
      },
      {
        code: 'CS3230',
        title: 'Design and Analysis of Algorithms',
        mcs: 4,
        status: 'ok',
        statusLabel: 'OK',
        tags: ['Core', 'Sem 1 & 2'],
        workload: '2-1-0-0-7 (10 hrs/wk)',
        prereqSummary: 'CS1231S (Y1S1) & CS2040S (Y1S2)',
        preclusionSummary: 'None',
        examInfo: '29 Apr · 120 mins',
        unlocks: ['CS4231', 'CS4234'],
      },
      {
        code: 'CS3243',
        title: 'Introduction to Artificial Intelligence',
        mcs: 4,
        status: 'warn',
        statusLabel: 'Offering?',
        tags: ['Focus Area', 'Sem 1 only'],
        workload: '2-1-0-3-4 (10 hrs/wk)',
        prereqSummary: 'CS1231S & CS2040S',
        preclusionSummary: 'CS2109S',
        examInfo: 'No Exam (Sem 2 check)',
        unlocks: [],
      },
    ],
  },
];

