import type {
  BranchId,
  BranchOverrides,
  CollectionPatch,
  DecisionNode,
  DecisionNodeId,
  FieldProvenance,
  LifeEvent,
  MultiverseProfile,
  RealityDiffItem,
  ResolvedReality,
  TimelineAttributes,
  TimelineBranch,
} from './types';

function applyCollectionPatch<T extends { id: string }>(
  base: T[],
  patch?: CollectionPatch<T>
): T[] {
  if (!patch) return [...base];
  const removeSet = new Set(patch.removeIds ?? []);
  const map = new Map<string, T>();

  for (const item of base) {
    if (!removeSet.has(item.id)) {
      map.set(item.id, item);
    }
  }
  for (const item of patch.upsert ?? []) {
    if (!removeSet.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function getBranchLineage(
  branchId: BranchId,
  branchesById: Record<BranchId, TimelineBranch>
): TimelineBranch[] {
  const lineage: TimelineBranch[] = [];
  const visited = new Set<BranchId>();
  let cursor: TimelineBranch | undefined = branchesById[branchId];

  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    lineage.unshift(cursor);
    cursor = cursor.parentBranchId ? branchesById[cursor.parentBranchId] : undefined;
  }

  return lineage;
}

export function resolveReality(
  branchId: BranchId,
  profile: MultiverseProfile
): ResolvedReality {
  const lineage = getBranchLineage(branchId, profile.branches);
  const targetBranch =
    lineage[lineage.length - 1] ?? profile.branches[profile.rootBranchId];

  const state: TimelineAttributes = structuredClone(profile.baseline);
  const provenance: Record<string, FieldProvenance> = {};

  const rootBranch = profile.branches[profile.rootBranchId];
  const setInitialProvenance = (keys: string[]) => {
    for (const key of keys) {
      provenance[key] = {
        sourceBranchId: rootBranch?.id ?? 'b_root',
        sourceBranchName: rootBranch?.name ?? 'Baseline',
        isOverriddenAtTarget: targetBranch.id === rootBranch?.id,
        inheritedFromRoot: true,
      };
    }
  };

  setInitialProvenance([
    'status.lifeState',
    'status.headline',
    'status.wellbeingNote',
    'status.isObservedReality',
    'status.quantumAmplitude',
    'appearance.age',
    'appearance.hair',
    'appearance.eyewear',
    'appearance.attire',
    'appearance.distinguishingFeatures',
    'appearance.styleSummary',
    'appearance.visualMarkers',
    'appearance.portraitUrl',
    'appearance.accentTone',
    'career.role',
    'career.organization',
    'career.industry',
    'career.employmentType',
    'career.workMode',
    'career.dailyFocus',
    'career.keyMilestones',
    'family.relationshipStatus',
    'family.householdSummary',
    'family.members',
    'environment.city',
    'environment.country',
    'environment.housingType',
    'environment.dailyRoutineSummary',
    'environment.socialCircle',
  ]);

  const markProvenance = (
    domain: string,
    keys: string[],
    branch: TimelineBranch
  ) => {
    for (const key of keys) {
      provenance[`${domain}.${key}`] = {
        sourceBranchId: branch.id,
        sourceBranchName: branch.name,
        isOverriddenAtTarget: branch.id === targetBranch.id,
        inheritedFromRoot: branch.id === profile.rootBranchId,
      };
    }
  };

  const mergeDefinedFields = <T extends object>(
    target: T,
    patch: Partial<T>
  ): string[] => {
    const updatedKeys: string[] = [];
    for (const key of Object.keys(patch) as Array<keyof T>) {
      const value = patch[key];
      if (value !== undefined) {
        target[key] = value as T[keyof T];
        updatedKeys.push(String(key));
      }
    }
    return updatedKeys;
  };

  for (const branch of lineage) {
    const o = branch.overrides;
    if (o.status) {
      const definedKeys = mergeDefinedFields(state.status, o.status);
      markProvenance('status', definedKeys, branch);
    }

    if (o.appearance) {
      const definedKeys = mergeDefinedFields(state.appearance, o.appearance);
      markProvenance('appearance', definedKeys, branch);
    }

    if (o.career) {
      const { keyMilestones, ...scalarCareer } = o.career;
      const definedKeys = mergeDefinedFields(state.career, scalarCareer);
      if (keyMilestones) {
        state.career.keyMilestones = applyCollectionPatch(
          state.career.keyMilestones,
          keyMilestones
        ).sort((a, b) => a.year - b.year);
        definedKeys.push('keyMilestones');
      }
      markProvenance('career', definedKeys, branch);
    }

    if (o.family) {
      const { members, ...scalarFamily } = o.family;
      const definedKeys = mergeDefinedFields(state.family, scalarFamily);
      if (members) {
        state.family.members = applyCollectionPatch(
          state.family.members,
          members
        );
        definedKeys.push('members');
      }
      markProvenance('family', definedKeys, branch);
    }

    if (o.environment) {
      const { socialCircle, ...scalarEnv } = o.environment;
      const definedKeys = mergeDefinedFields(state.environment, scalarEnv);
      if (socialCircle) {
        const nextSet = new Set(state.environment.socialCircle);
        socialCircle.remove?.forEach((s) => nextSet.delete(s));
        socialCircle.add?.forEach((s) => nextSet.add(s));
        state.environment.socialCircle = Array.from(nextSet);
        definedKeys.push('socialCircle');
      }
      markProvenance('environment', definedKeys, branch);
    }
  }

  const lineageIds = new Set(lineage.map((b) => b.id));
  const events: LifeEvent[] = profile.lifeEvents
    .filter((ev) => lineageIds.has(ev.branchId))
    .sort((a, b) => a.year - b.year);

  return {
    branch: targetBranch,
    lineage,
    attributes: state,
    events,
    provenance,
  };
}

export function diffRealities(
  branchAId: BranchId,
  branchBId: BranchId,
  profile: MultiverseProfile
): RealityDiffItem[] {
  const a = resolveReality(branchAId, profile).attributes;
  const b = resolveReality(branchBId, profile).attributes;

  const formatMembers = (members: TimelineAttributes['family']['members']) =>
    members.length === 0
      ? 'None listed'
      : members.map((m) => `${m.name} (${m.relation})`).join(', ');

  const formatMilestones = (
    milestones: TimelineAttributes['career']['keyMilestones']
  ) =>
    milestones.length === 0
      ? 'None listed'
      : milestones.map((m) => `${m.year}: ${m.title}`).join(' · ');

  const rows: Array<Omit<RealityDiffItem, 'changed'>> = [
    {
      domain: 'Status',
      field: 'status.lifeState',
      label: 'Life State',
      valueA: a.status.lifeState,
      valueB: b.status.lifeState,
    },
    {
      domain: 'Status',
      field: 'status.headline',
      label: 'Reality Headline',
      valueA: a.status.headline,
      valueB: b.status.headline,
    },
    {
      domain: 'Status',
      field: 'status.wellbeingNote',
      label: 'Wellbeing & Momentum',
      valueA: a.status.wellbeingNote,
      valueB: b.status.wellbeingNote,
    },
    {
      domain: 'Physical Appearance',
      field: 'appearance.hair',
      label: 'Hair',
      valueA: a.appearance.hair,
      valueB: b.appearance.hair,
    },
    {
      domain: 'Physical Appearance',
      field: 'appearance.eyewear',
      label: 'Eyewear',
      valueA: a.appearance.eyewear,
      valueB: b.appearance.eyewear,
    },
    {
      domain: 'Physical Appearance',
      field: 'appearance.attire',
      label: 'Signature Attire',
      valueA: a.appearance.attire,
      valueB: b.appearance.attire,
    },
    {
      domain: 'Physical Appearance',
      field: 'appearance.distinguishingFeatures',
      label: 'Distinguishing Features',
      valueA: a.appearance.distinguishingFeatures,
      valueB: b.appearance.distinguishingFeatures,
    },
    {
      domain: 'Career',
      field: 'career.role',
      label: 'Role & Title',
      valueA: `${a.career.role} at ${a.career.organization}`,
      valueB: `${b.career.role} at ${b.career.organization}`,
    },
    {
      domain: 'Career',
      field: 'career.industry',
      label: 'Industry & Mode',
      valueA: `${a.career.industry} (${a.career.employmentType}, ${a.career.workMode})`,
      valueB: `${b.career.industry} (${b.career.employmentType}, ${b.career.workMode})`,
    },
    {
      domain: 'Career',
      field: 'career.keyMilestones',
      label: 'Career Milestones',
      valueA: formatMilestones(a.career.keyMilestones),
      valueB: formatMilestones(b.career.keyMilestones),
    },
    {
      domain: 'Family',
      field: 'family.relationshipStatus',
      label: 'Relationship Status',
      valueA: a.family.relationshipStatus,
      valueB: b.family.relationshipStatus,
    },
    {
      domain: 'Family',
      field: 'family.householdSummary',
      label: 'Household Structure',
      valueA: a.family.householdSummary,
      valueB: b.family.householdSummary,
    },
    {
      domain: 'Family',
      field: 'family.members',
      label: 'Family Members',
      valueA: formatMembers(a.family.members),
      valueB: formatMembers(b.family.members),
    },
    {
      domain: 'Environment',
      field: 'environment.city',
      label: 'Location',
      valueA: `${a.environment.city}, ${a.environment.country}`,
      valueB: `${b.environment.city}, ${b.environment.country}`,
    },
    {
      domain: 'Environment',
      field: 'environment.housingType',
      label: 'Home & Setting',
      valueA: a.environment.housingType,
      valueB: b.environment.housingType,
    },
    {
      domain: 'Environment',
      field: 'environment.dailyRoutineSummary',
      label: 'Daily Rhythm',
      valueA: a.environment.dailyRoutineSummary,
      valueB: b.environment.dailyRoutineSummary,
    },
  ];

  return rows.map((row) => ({
    ...row,
    changed: row.valueA.trim() !== row.valueB.trim(),
  }));
}

export interface CreateBranchForkInput {
  parentBranchId: BranchId;
  existingDecisionNodeId?: DecisionNodeId;
  decisionTitle: string;
  decisionContext: string;
  decisionYear: number;
  optionLabel: string;
  optionSummary: string;
  branchName: string;
  divergenceSummary: string;
  quantumWeight: number;
  overrides: BranchOverrides;
  initialEventTitle?: string;
}

export function createBranchFork(
  profile: MultiverseProfile,
  input: CreateBranchForkInput
): {
  nextProfile: MultiverseProfile;
  createdBranchId: BranchId;
  createdDecisionNodeId: DecisionNodeId;
} {
  const parentBranch = profile.branches[input.parentBranchId];
  if (!parentBranch) {
    throw new Error(`Parent branch ${input.parentBranchId} does not exist.`);
  }

  const timestamp = Date.now().toString(36);
  const createdBranchId = `b_${timestamp}`;
  const createdOptionId = `opt_${timestamp}`;
  let createdDecisionNodeId = input.existingDecisionNodeId ?? `dn_${timestamp}`;

  const nextBranches = { ...profile.branches };
  const nextDecisionNodes = { ...profile.decisionNodes };

  if (input.existingDecisionNodeId && nextDecisionNodes[input.existingDecisionNodeId]) {
    const existingNode = nextDecisionNodes[input.existingDecisionNodeId];
    nextDecisionNodes[input.existingDecisionNodeId] = {
      ...existingNode,
      options: [
        ...existingNode.options,
        {
          id: createdOptionId,
          label: input.optionLabel,
          summary: input.optionSummary,
          isObserved: false,
          resultingBranchId: createdBranchId,
          quantumWeight: input.quantumWeight,
        },
      ],
    };
  } else {
    createdDecisionNodeId = `dn_${timestamp}`;
    const newNode: DecisionNode = {
      id: createdDecisionNodeId,
      profileId: profile.id,
      parentBranchId: parentBranch.id,
      year: input.decisionYear,
      ageAtDecision: Math.max(1, input.decisionYear - profile.birthYear),
      title: input.decisionTitle,
      context: input.decisionContext,
      options: [
        {
          id: `${createdOptionId}_base`,
          label: `Continue along ${parentBranch.name}`,
          summary: 'Original trajectory remains active on the parent timeline.',
          isObserved: true,
          resultingBranchId: parentBranch.id,
          quantumWeight: Math.max(0.1, Number((1 - input.quantumWeight).toFixed(2))),
        },
        {
          id: createdOptionId,
          label: input.optionLabel,
          summary: input.optionSummary,
          isObserved: false,
          resultingBranchId: createdBranchId,
          quantumWeight: input.quantumWeight,
        },
      ],
    };
    nextDecisionNodes[createdDecisionNodeId] = newNode;
  }

  const newBranch: TimelineBranch = {
    id: createdBranchId,
    profileId: profile.id,
    name: input.branchName,
    parentBranchId: parentBranch.id,
    originDecisionNodeId: createdDecisionNodeId,
    originOptionId: createdOptionId,
    materializedPath: `${parentBranch.materializedPath}/${createdBranchId}`,
    depth: parentBranch.depth + 1,
    divergenceSummary: input.divergenceSummary,
    overrides: input.overrides,
    createdAt: new Date().toISOString(),
  };

  nextBranches[createdBranchId] = newBranch;

  const nextEvents = [...profile.lifeEvents];
  if (input.initialEventTitle?.trim()) {
    nextEvents.push({
      id: `ev_${timestamp}`,
      branchId: createdBranchId,
      year: input.decisionYear,
      age: Math.max(1, input.decisionYear - profile.birthYear),
      category: 'milestone',
      title: input.initialEventTitle.trim(),
      description: input.divergenceSummary,
    });
  }

  return {
    createdBranchId,
    createdDecisionNodeId,
    nextProfile: {
      ...profile,
      branches: nextBranches,
      decisionNodes: nextDecisionNodes,
      lifeEvents: nextEvents,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function getChildBranches(
  parentBranchId: BranchId,
  profile: MultiverseProfile
): TimelineBranch[] {
  return Object.values(profile.branches).filter(
    (b) => b.parentBranchId === parentBranchId
  );
}

export function getLeafBranches(profile: MultiverseProfile): TimelineBranch[] {
  const parentIds = new Set(
    Object.values(profile.branches)
      .map((b) => b.parentBranchId)
      .filter((id): id is BranchId => Boolean(id))
  );
  return Object.values(profile.branches).filter((b) => !parentIds.has(b.id));
}
