export const TYPESCRIPT_SCHEMA_SPEC = `// Multiverse Me — Copy-on-Write Branching Timeline Schema

export interface TimelineAttributes {
  status: {
    lifeState: 'thriving' | 'building' | 'transitioning' | 'sabbatical' | 'reflective';
    headline: string;
    wellbeingNote: string;
    isObservedReality: boolean;
    quantumAmplitude: number; // |α|² branch weight
  };
  appearance: {
    age: number;
    hair: string;
    eyewear: string;
    attire: string;
    distinguishingFeatures: string;
    styleSummary: string;
    visualMarkers: string[];
    portraitUrl?: string;
    accentTone: 'emerald' | 'sky' | 'amber' | 'violet' | 'rose';
  };
  career: {
    role: string;
    organization: string;
    industry: string;
    employmentType: 'employed' | 'founder' | 'academic' | 'fellow' | 'independent';
    workMode: 'onsite' | 'hybrid' | 'remote' | 'studio' | 'field';
    dailyFocus: string;
    keyMilestones: Array<{ id: string; year: number; title: string; impact: string }>;
  };
  family: {
    relationshipStatus: 'single' | 'partnered' | 'married' | 'divorced';
    householdSummary: string;
    members: Array<{
      id: string;
      name: string;
      relation: 'partner' | 'spouse' | 'child' | 'parent' | 'sibling' | 'pet';
      birthYear?: number;
      occupationOrStage?: string;
      notes?: string;
    }>;
  };
  environment: {
    city: string;
    country: string;
    housingType: string;
    dailyRoutineSummary: string;
    socialCircle: string[];
  };
}

export interface DecisionNode {
  id: string;
  profileId: string;
  parentBranchId: string;       // Timeline branch where the crossroads occurred
  year: number;
  ageAtDecision: number;
  title: string;
  context: string;
  options: Array<{
    id: string;
    label: string;
    summary: string;
    isObserved: boolean;
    resultingBranchId: string;
    quantumWeight: number;
  }>;
}

export interface TimelineBranch {
  id: string;
  profileId: string;
  name: string;
  parentBranchId: string | null;       // null only for root baseline
  originDecisionNodeId: string | null; // DecisionNode that spawned this branch
  originOptionId: string | null;
  materializedPath: string;            // e.g. "b_root/b_tokyo_robotics/b_vienna_cellist"
  depth: number;
  divergenceSummary: string;
  overrides: BranchOverrides;          // Sparse delta: inherits omitted fields from parent
}

export interface LifeEvent {
  id: string;
  branchId: string;
  year: number;
  age: number;
  category: 'career' | 'family' | 'appearance' | 'relocation' | 'milestone';
  title: string;
  description: string;
}`;

export const POSTGRES_DDL_SPEC = `-- Multiverse Me — Relational Storage Schema (PostgreSQL + JSONB + ltree)

CREATE EXTENSION IF NOT EXISTS ltree;

CREATE TABLE multiverse_profiles (
  id             TEXT PRIMARY KEY,
  subject_name   TEXT NOT NULL,
  birth_year     INTEGER NOT NULL,
  root_branch_id TEXT NOT NULL,
  baseline_json  JSONB NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE decision_nodes (
  id               TEXT PRIMARY KEY,
  profile_id       TEXT NOT NULL REFERENCES multiverse_profiles(id) ON DELETE CASCADE,
  parent_branch_id TEXT NOT NULL,
  year             INTEGER NOT NULL,
  age_at_decision  INTEGER NOT NULL,
  title            TEXT NOT NULL,
  context          TEXT NOT NULL,
  options_json     JSONB NOT NULL
);

CREATE TABLE timeline_branches (
  id                       TEXT PRIMARY KEY,
  profile_id               TEXT NOT NULL REFERENCES multiverse_profiles(id) ON DELETE CASCADE,
  name                     TEXT NOT NULL,
  parent_branch_id         TEXT REFERENCES timeline_branches(id) ON DELETE RESTRICT,
  origin_decision_node_id  TEXT REFERENCES decision_nodes(id) ON DELETE SET NULL,
  origin_option_id         TEXT,
  materialized_path        LTREE NOT NULL,
  depth                    INTEGER NOT NULL CHECK (depth >= 0),
  divergence_summary       TEXT NOT NULL,
  overrides_json           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (origin_decision_node_id, origin_option_id)
);

CREATE INDEX idx_branches_path ON timeline_branches USING GIST (materialized_path);
CREATE INDEX idx_branches_parent ON timeline_branches (profile_id, parent_branch_id);

CREATE TABLE life_events (
  id          TEXT PRIMARY KEY,
  branch_id   TEXT NOT NULL REFERENCES timeline_branches(id) ON DELETE CASCADE,
  year        INTEGER NOT NULL,
  age         INTEGER NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('career','family','appearance','relocation','milestone')),
  title       TEXT NOT NULL,
  description TEXT NOT NULL
);`;
