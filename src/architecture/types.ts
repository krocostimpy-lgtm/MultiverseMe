export type BranchId = string;
export type DecisionNodeId = string;
export type OptionId = string;
export type LifeEventId = string;

export type AccentTone = 'emerald' | 'sky' | 'amber' | 'violet' | 'rose';

export type LifeState =
  | 'thriving'
  | 'building'
  | 'transitioning'
  | 'sabbatical'
  | 'reflective';

export type EmploymentType =
  | 'employed'
  | 'founder'
  | 'academic'
  | 'fellow'
  | 'independent';

export type WorkMode = 'onsite' | 'hybrid' | 'remote' | 'studio' | 'field';

export type RelationshipStatus =
  | 'single'
  | 'partnered'
  | 'married'
  | 'divorced';

export type FamilyRelation =
  | 'partner'
  | 'spouse'
  | 'child'
  | 'parent'
  | 'sibling'
  | 'pet';

export interface TimelineStatus {
  lifeState: LifeState;
  headline: string;
  wellbeingNote: string;
  isObservedReality: boolean;
  quantumAmplitude: number;
}

export interface PhysicalAppearance {
  age: number;
  hair: string;
  eyewear: string;
  attire: string;
  distinguishingFeatures: string;
  styleSummary: string;
  visualMarkers: string[];
  portraitUrl?: string;
  accentTone: AccentTone;
}

export interface CareerMilestone {
  id: string;
  year: number;
  title: string;
  impact: string;
}

export interface CareerProfile {
  role: string;
  organization: string;
  industry: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  dailyFocus: string;
  keyMilestones: CareerMilestone[];
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: FamilyRelation;
  birthYear?: number;
  occupationOrStage?: string;
  notes?: string;
}

export interface FamilyProfile {
  relationshipStatus: RelationshipStatus;
  householdSummary: string;
  members: FamilyMember[];
}

export interface EnvironmentProfile {
  city: string;
  country: string;
  housingType: string;
  dailyRoutineSummary: string;
  socialCircle: string[];
}

export interface TimelineAttributes {
  status: TimelineStatus;
  appearance: PhysicalAppearance;
  career: CareerProfile;
  family: FamilyProfile;
  environment: EnvironmentProfile;
}

export interface CollectionPatch<T extends { id: string }> {
  upsert?: T[];
  removeIds?: string[];
}

export interface BranchOverrides {
  status?: Partial<TimelineStatus>;
  appearance?: Partial<PhysicalAppearance>;
  career?: Partial<Omit<CareerProfile, 'keyMilestones'>> & {
    keyMilestones?: CollectionPatch<CareerMilestone>;
  };
  family?: Partial<Omit<FamilyProfile, 'members'>> & {
    members?: CollectionPatch<FamilyMember>;
  };
  environment?: Partial<Omit<EnvironmentProfile, 'socialCircle'>> & {
    socialCircle?: {
      add?: string[];
      remove?: string[];
    };
  };
}

export type LifeEventCategory =
  | 'career'
  | 'family'
  | 'appearance'
  | 'relocation'
  | 'milestone';

export interface LifeEvent {
  id: LifeEventId;
  branchId: BranchId;
  year: number;
  age: number;
  category: LifeEventCategory;
  title: string;
  description: string;
}

export interface DecisionOption {
  id: OptionId;
  label: string;
  summary: string;
  isObserved: boolean;
  resultingBranchId: BranchId;
  quantumWeight: number;
}

export interface DecisionNode {
  id: DecisionNodeId;
  profileId: string;
  parentBranchId: BranchId;
  year: number;
  ageAtDecision: number;
  title: string;
  context: string;
  options: DecisionOption[];
}

export interface TimelineBranch {
  id: BranchId;
  profileId: string;
  name: string;
  parentBranchId: BranchId | null;
  originDecisionNodeId: DecisionNodeId | null;
  originOptionId: OptionId | null;
  materializedPath: string;
  depth: number;
  divergenceSummary: string;
  overrides: BranchOverrides;
  createdAt: string;
}

export interface MultiverseProfile {
  id: string;
  subjectName: string;
  birthYear: number;
  bio: string;
  rootBranchId: BranchId;
  baseline: TimelineAttributes;
  branches: Record<BranchId, TimelineBranch>;
  decisionNodes: Record<DecisionNodeId, DecisionNode>;
  lifeEvents: LifeEvent[];
  updatedAt: string;
}

export interface FieldProvenance {
  sourceBranchId: BranchId;
  sourceBranchName: string;
  isOverriddenAtTarget: boolean;
  inheritedFromRoot: boolean;
}

export interface ResolvedReality {
  branch: TimelineBranch;
  lineage: TimelineBranch[];
  attributes: TimelineAttributes;
  events: LifeEvent[];
  provenance: Record<string, FieldProvenance>;
}

export interface RealityDiffItem {
  domain: 'Status' | 'Physical Appearance' | 'Career' | 'Family' | 'Environment';
  field: string;
  label: string;
  valueA: string;
  valueB: string;
  changed: boolean;
}
