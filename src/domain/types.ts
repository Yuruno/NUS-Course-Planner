export type SemesterNumber = 1 | 2 | 3 | 4;

export type PrereqTree =
  | string
  | { and: PrereqTree[] }
  | { or: PrereqTree[] }
  | { nOf: [number, PrereqTree[]] };

export interface SemesterOffering {
  semester: SemesterNumber;
  examDate?: string;
  examDuration?: number;
}

export interface ModuleAttributes {
  su?: boolean;
  year?: boolean;
  mpes1?: boolean;
  mpes2?: boolean;
  [key: string]: boolean | undefined;
}

export interface ModuleInfo {
  moduleCode: string;
  title: string;
  moduleCredit: string;
  department?: string;
  faculty?: string;
  description?: string;
  prerequisite?: string;
  prerequisiteRule?: string;
  preclusion?: string;
  preclusionRule?: string;
  corequisite?: string;
  corequisiteRule?: string;
  prereqTree?: PrereqTree;
  fulfillRequirements?: string[];
  workload?: number[] | string;
  attributes?: ModuleAttributes;
  semesterData: SemesterOffering[];
  isCustom?: boolean;
}

export interface ModuleListItem {
  moduleCode: string;
  title: string;
  semesters: SemesterNumber[];
}

export interface SemesterSlot {
  id: string;
  year: number;
  semester: SemesterNumber;
  label: string;
  moduleCodes: string[];
  completed?: boolean;
}

export interface RequirementBucket {
  id: string;
  name: string;
  targetMcs: number;
  /** Exact codes or wildcard prefixes (e.g., "CS32%"), or "*" for Unrestricted Electives catch-all */
  patterns: string[];
  /** Optional minimum level (e.g., 3000) for modules matched by patterns */
  minLevel?: number;
}

export interface ProgrammeRevision {
  effectiveFrom: string;
  totalTargetMcs?: number;
  buckets: RequirementBucket[];
}

export interface CourseProgramme {
  id: string;
  name: string;
  totalTargetMcs: number;
  effectiveFrom?: string;
  buckets: RequirementBucket[];
  revisions?: ProgrammeRevision[];
}

export interface PlanSettings {
  minRegularMcs: number;
  maxRegularMcs: number;
  overloadThresholdMcs: number;
}

export interface StudyPlan {
  version: 2;
  cohortYear: string;
  acadYear: string;
  programmeId: string;
  customBuckets?: RequirementBucket[];
  exemptions: string[];
  semesters: SemesterSlot[];
  customModules: Record<string, ModuleInfo>;
  settings: PlanSettings;
}

export type IssueSeverity = 'error' | 'warn';
export type ModuleStatus = 'ok' | 'warn' | 'error';

export type IssueCategory =
  | 'prereq'
  | 'coreq'
  | 'preclusion'
  | 'offering'
  | 'duplicate'
  | 'exam-clash'
  | 'mc-load'
  | 'requirement';

export interface ValidationIssue {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  moduleCode?: string;
  relatedModuleCodes?: string[];
  semesterId?: string;
  title: string;
  detail: string;
}

export interface ModuleValidation {
  moduleCode: string;
  semesterId: string;
  status: ModuleStatus;
  statusLabel: string;
  issues: ValidationIssue[];
  prereqSatisfied: boolean;
  missingPrereqSummary: string;
  coreqSatisfied: boolean;
  missingCoreqs: string[];
  preclusionConflicts: string[];
}

export interface SemesterValidation {
  semesterId: string;
  totalMcs: number;
  weeklyHours: number | null;
  mcLoadWarning?: string;
  issues: ValidationIssue[];
}

export interface BucketProgress {
  bucketId: string;
  name: string;
  completedMcs: number;
  targetMcs: number;
  matchedModules: string[];
  satisfied: boolean;
}

export interface PlanValidationResult {
  totalMcs: number;
  plannedModuleCount: number;
  issues: ValidationIssue[];
  errorCount: number;
  warningCount: number;
  moduleResults: Record<string, ModuleValidation>;
  semesterResults: Record<string, SemesterValidation>;
  requirementProgress: BucketProgress[];
}
