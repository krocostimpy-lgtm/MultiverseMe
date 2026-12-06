import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Edit3,
  GitBranch,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  BranchId,
  BranchOverrides,
  FamilyRelation,
  LifeEventCategory,
  LifeState,
  MultiverseProfile,
  RelationshipStatus,
} from '../architecture/types';
import { resolveReality } from '../architecture/resolver';
import { PortraitFrame } from './PortraitFrame';

interface TimelineTreeViewProps {
  profile: MultiverseProfile;
  selectedBranchId: BranchId;
  onSelectBranch: (branchId: BranchId) => void;
  onOpenForkModal: (parentBranchId: BranchId) => void;
  onUpdateBranchOverrides: (
    branchId: BranchId,
    updater: (prev: BranchOverrides) => BranchOverrides
  ) => void;
  onAddLifeEvent: (
    branchId: BranchId,
    year: number,
    category: LifeEventCategory,
    title: string,
    description: string
  ) => void;
}

interface PositionedNode {
  branchId: BranchId;
  x: number;
  y: number;
}

export function TimelineTreeView({
  profile,
  selectedBranchId,
  onSelectBranch,
  onOpenForkModal,
  onUpdateBranchOverrides,
  onAddLifeEvent,
}: TimelineTreeViewProps) {
  const [editing, setEditing] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventYear, setEventYear] = useState(2025);
  const [eventCategory, setEventCategory] =
    useState<LifeEventCategory>('milestone');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');

  const [newMemName, setNewMemName] = useState('');
  const [newMemRel, setNewMemRel] = useState<FamilyRelation>('partner');
  const [newMemNote, setNewMemNote] = useState('');

  const resolved = useMemo(
    () => resolveReality(selectedBranchId, profile),
    [selectedBranchId, profile]
  );

  const { nodes, edges, svgWidth, svgHeight } = useMemo(() => {
    const branches = Object.values(profile.branches);
    const maxDepth = Math.max(0, ...branches.map((b) => b.depth));
    const byDepth = new Map<number, typeof branches>();
    for (const b of branches) {
      const list = byDepth.get(b.depth) ?? [];
      list.push(b);
      byDepth.set(b.depth, list);
    }

    const colWidth = 270;
    const width = Math.max(760, (maxDepth + 1) * colWidth + 80);
    const maxRows = Math.max(
      1,
      ...Array.from(byDepth.values()).map((l) => l.length)
    );
    const height = Math.max(290, maxRows * 96 + 60);

    const positioned: Record<BranchId, PositionedNode> = {};
    byDepth.forEach((list, depth) => {
      const sorted = [...list].sort((a, b) =>
        a.materializedPath.localeCompare(b.materializedPath)
      );
      sorted.forEach((b, index) => {
        const spacing = height / (sorted.length + 1);
        positioned[b.id] = {
          branchId: b.id,
          x: 110 + depth * colWidth,
          y: spacing * (index + 1),
        };
      });
    });

    const edgeList = branches
      .filter((b) => b.parentBranchId && positioned[b.parentBranchId])
      .map((b) => ({
        from: positioned[b.parentBranchId!],
        to: positioned[b.id],
        branch: b,
      }));

    return {
      nodes: Object.values(positioned),
      edges: edgeList,
      svgWidth: width,
      svgHeight: height,
    };
  }, [profile.branches]);

  const handleFieldOverride = (
    domain: 'status' | 'appearance' | 'career' | 'family' | 'environment',
    field: string,
    value: string | undefined
  ) => {
    onUpdateBranchOverrides(selectedBranchId, (prev) => ({
      ...prev,
      [domain]: {
        ...(prev[domain] ?? {}),
        [field]: value,
      },
    }));
  };

  const handleAddMember = (e: FormEvent) => {
    e.preventDefault();
    if (!newMemName.trim()) return;
    const id = `fam_${Date.now().toString(36)}`;
    onUpdateBranchOverrides(selectedBranchId, (prev) => {
      const existingUpserts = prev.family?.members?.upsert ?? [];
      const existingRemovals = prev.family?.members?.removeIds ?? [];
      return {
        ...prev,
        family: {
          ...(prev.family ?? {}),
          members: {
            upsert: [
              ...existingUpserts,
              {
                id,
                name: newMemName.trim(),
                relation: newMemRel,
                notes: newMemNote.trim() || undefined,
              },
            ],
            removeIds: existingRemovals,
          },
        },
      };
    });
    setNewMemName('');
    setNewMemNote('');
  };

  const handleRemoveMemberInBranch = (memberId: string) => {
    onUpdateBranchOverrides(selectedBranchId, (prev) => {
      const existingUpserts = (prev.family?.members?.upsert ?? []).filter(
        (m) => m.id !== memberId
      );
      const existingRemovals = new Set(prev.family?.members?.removeIds ?? []);
      existingRemovals.add(memberId);
      return {
        ...prev,
        family: {
          ...(prev.family ?? {}),
          members: {
            upsert: existingUpserts,
            removeIds: Array.from(existingRemovals),
          },
        },
      };
    });
  };

  const handleSubmitEvent = (e: FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    onAddLifeEvent(
      selectedBranchId,
      eventYear,
      eventCategory,
      eventTitle.trim(),
      eventDesc.trim() || 'Recorded chronological life event.'
    );
    setEventTitle('');
    setEventDesc('');
    setShowEventForm(false);
  };

  const renderProvenanceLabel = (key: string) => {
    const p = resolved.provenance[key];
    if (!p) return null;
    if (resolved.branch.depth === 0) {
      return (
        <span className="text-[11px] text-slate-500">Starting baseline</span>
      );
    }
    return p.isOverriddenAtTarget ? (
      <span className="text-[11px] text-amber-400">
        Changed on this timeline
      </span>
    ) : (
      <span className="text-[11px] text-slate-500">
        Carried over from {p.sourceBranchName}
      </span>
    );
  };

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-6 py-8">
      {/* Interactive Branching Map */}
      <div className="rounded-xl border border-slate-800 bg-[#101520] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs font-medium text-sky-400">
              Life Map · Click any timeline box below to inspect or customize it
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-white">
              {profile.subjectName}’s Branching Timelines
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenForkModal(selectedBranchId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Branch from Here
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-800/80 bg-[#090C12]">
          <svg
            width={svgWidth}
            height={svgHeight}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="block"
          >
            {edges.map(({ from, to, branch }) => {
              const r = resolveReality(branch.id, profile);
              const isObserved = r.attributes.status.isObservedReality;
              const isSelected = branch.id === selectedBranchId;
              const stroke = isSelected
                ? '#38BDF8'
                : isObserved
                ? '#10B981'
                : '#475569';
              const midX = (from.x + to.x) / 2;
              return (
                <path
                  key={`edge_${branch.id}`}
                  d={`M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.5 : 1.75}
                />
              );
            })}

            {nodes.map(({ branchId, x, y }) => {
              const branch = profile.branches[branchId];
              const r = resolveReality(branchId, profile);
              const isSelected = branchId === selectedBranchId;
              const isObserved = r.attributes.status.isObservedReality;
              const nodeColor = isSelected
                ? '#38BDF8'
                : isObserved
                ? '#10B981'
                : '#F59E0B';
              const decision = branch.originDecisionNodeId
                ? profile.decisionNodes[branch.originDecisionNodeId]
                : undefined;

              return (
                <g
                  key={branchId}
                  onClick={() => onSelectBranch(branchId)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x - 95}
                    y={y - 28}
                    width={215}
                    height={56}
                    rx={8}
                    fill={isSelected ? '#152033' : '#101520'}
                    stroke={nodeColor}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <text
                    x={x - 81}
                    y={y - 6}
                    fill="#F8FAFC"
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {branch.name.length > 26
                      ? `${branch.name.slice(0, 25)}…`
                      : branch.name}
                  </text>
                  <text
                    x={x - 81}
                    y={y + 13}
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {decision ? `${decision.year} · ` : 'Start · '}
                    {r.attributes.environment.city} ·{' '}
                    {Math.round(r.attributes.status.quantumAmplitude * 100)}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Selected Reality Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <PortraitFrame
            subjectName={profile.subjectName}
            branchName={resolved.branch.name}
            city={resolved.attributes.environment.city}
            appearance={resolved.attributes.appearance}
          />

          <div className="rounded-xl border border-slate-800 bg-[#101520] p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-300">
                Life Events on This Path
              </p>
              <button
                type="button"
                onClick={() => setShowEventForm((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Event
              </button>
            </div>

            {showEventForm && (
              <form
                onSubmit={handleSubmitEvent}
                className="mt-3 space-y-2.5 border-b border-slate-800 pb-4"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={eventYear}
                    onChange={(e) => setEventYear(Number(e.target.value))}
                    className="rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs font-mono text-white"
                  />
                  <select
                    value={eventCategory}
                    onChange={(e) =>
                      setEventCategory(e.target.value as LifeEventCategory)
                    }
                    className="rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="milestone">Milestone</option>
                    <option value="career">Career</option>
                    <option value="family">Family</option>
                    <option value="appearance">Appearance</option>
                    <option value="relocation">Move / City</option>
                  </select>
                </div>
                <input
                  required
                  type="text"
                  placeholder="What happened?"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Short note about this moment"
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="w-full rounded-md bg-sky-500 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                >
                  Save Event
                </button>
              </form>
            )}

            <div className="mt-3 space-y-3">
              {resolved.events.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No milestones added yet. Click “Add Event” above to record
                  key moments.
                </p>
              ) : (
                resolved.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="border-b border-slate-800/70 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums text-sky-400">
                        {ev.year}
                      </span>
                      <span className="text-slate-500 capitalize">
                        {ev.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-white">
                      {ev.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {ev.description}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right 8 cols */}
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-xl border border-slate-800 bg-[#101520] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  <span
                    className={
                      resolved.attributes.status.isObservedReality
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }
                  >
                    {resolved.attributes.status.isObservedReality
                      ? 'Original Reality'
                      : 'Alternate Reality'}
                  </span>
                  <span className="mx-2 text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    From {resolved.lineage.map((b) => b.name).join(' → ')}
                  </span>
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-white">
                  {resolved.branch.name}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {resolved.branch.divergenceSummary}
                </p>
              </div>

              {resolved.branch.depth > 0 && (
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    editing
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'border border-slate-700 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {editing ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Done Editing
                    </>
                  ) : (
                    <>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit This Reality
                    </>
                  )}
                </button>
              )}
            </div>

            {/* 1. STATUS */}
            <div className="mt-5 space-y-3 border-b border-slate-800 pb-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                  Status &amp; Summary
                </h3>
                {renderProvenanceLabel('status.headline')}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs text-slate-400">Life State</label>
                  {editing && resolved.branch.depth > 0 ? (
                    <select
                      value={resolved.attributes.status.lifeState}
                      onChange={(e) =>
                        handleFieldOverride(
                          'status',
                          'lifeState',
                          e.target.value as LifeState
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-sm text-white"
                    >
                      <option value="thriving">Thriving</option>
                      <option value="building">Building</option>
                      <option value="transitioning">Transitioning</option>
                      <option value="sabbatical">Sabbatical</option>
                      <option value="reflective">Reflective</option>
                    </select>
                  ) : (
                    <p className="mt-1 text-sm font-semibold capitalize text-white">
                      {resolved.attributes.status.lifeState}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-slate-400">Headline</label>
                    {editing &&
                      resolved.branch.depth > 0 &&
                      resolved.branch.overrides.status?.headline !==
                        undefined && (
                        <button
                          type="button"
                          onClick={() =>
                            handleFieldOverride('status', 'headline', undefined)
                          }
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Reset to parent
                        </button>
                      )}
                  </div>
                  {editing && resolved.branch.depth > 0 ? (
                    <input
                      type="text"
                      value={resolved.attributes.status.headline}
                      onChange={(e) =>
                        handleFieldOverride('status', 'headline', e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-sm text-white"
                    />
                  ) : (
                    <p className="mt-1 text-sm font-medium text-white">
                      {resolved.attributes.status.headline}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* 2. PHYSICAL APPEARANCE */}
            <div className="mt-5 space-y-3 border-b border-slate-800 pb-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                  Physical Appearance
                </h3>
                {renderProvenanceLabel('appearance.attire')}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(
                  [
                    ['hair', 'Hair'],
                    ['eyewear', 'Glasses / Eyewear'],
                    ['attire', 'Clothing Style'],
                    ['distinguishingFeatures', 'Distinctive Details'],
                  ] as const
                ).map(([fieldKey, label]) => {
                  const isOverridden =
                    resolved.branch.overrides.appearance?.[fieldKey] !==
                    undefined;
                  return (
                    <div key={fieldKey}>
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-slate-400">{label}</label>
                        {editing && resolved.branch.depth > 0 && isOverridden && (
                          <button
                            type="button"
                            onClick={() =>
                              handleFieldOverride(
                                'appearance',
                                fieldKey,
                                undefined
                              )
                            }
                            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reset to parent
                          </button>
                        )}
                      </div>
                      {editing && resolved.branch.depth > 0 ? (
                        <input
                          type="text"
                          value={resolved.attributes.appearance[fieldKey]}
                          onChange={(e) =>
                            handleFieldOverride(
                              'appearance',
                              fieldKey,
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-sm text-white"
                        />
                      ) : (
                        <p className="mt-1 text-sm text-slate-200">
                          {resolved.attributes.appearance[fieldKey]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. CAREER */}
            <div className="mt-5 space-y-3 border-b border-slate-800 pb-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                  Career &amp; Work
                </h3>
                {renderProvenanceLabel('career.role')}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {(
                  [
                    ['role', 'Job Title'],
                    ['organization', 'Company / Studio'],
                    ['industry', 'Field'],
                  ] as const
                ).map(([fieldKey, label]) => (
                  <div key={fieldKey}>
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-slate-400">{label}</label>
                      {editing &&
                        resolved.branch.depth > 0 &&
                        resolved.branch.overrides.career?.[fieldKey] !==
                          undefined && (
                          <button
                            type="button"
                            onClick={() =>
                              handleFieldOverride('career', fieldKey, undefined)
                            }
                            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reset to parent
                          </button>
                        )}
                    </div>
                    {editing && resolved.branch.depth > 0 ? (
                      <input
                        type="text"
                        value={resolved.attributes.career[fieldKey]}
                        onChange={(e) =>
                          handleFieldOverride('career', fieldKey, e.target.value)
                        }
                        className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-sm text-white"
                      />
                    ) : (
                      <p className="mt-1 text-sm font-medium text-white">
                        {resolved.attributes.career[fieldKey]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <p className="text-xs text-slate-400">Career Milestones</p>
                <div className="mt-2 space-y-2">
                  {resolved.attributes.career.keyMilestones.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No career milestones listed yet.
                    </p>
                  ) : (
                    resolved.attributes.career.keyMilestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#090C12] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono tabular-nums text-sky-400">
                            {ms.year}
                          </span>
                          <span className="mx-2 text-slate-600">·</span>
                          <span className="font-medium text-white">
                            {ms.title}
                          </span>
                        </div>
                        <span className="text-slate-400">{ms.impact}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* 4. FAMILY MEMBERS */}
            <div className="mt-5 space-y-3 border-b border-slate-800 pb-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                  Family &amp; Household
                </h3>
                {renderProvenanceLabel('family.members')}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs text-slate-400">
                    Relationship Status
                  </label>
                  {editing && resolved.branch.depth > 0 ? (
                    <select
                      value={resolved.attributes.family.relationshipStatus}
                      onChange={(e) =>
                        handleFieldOverride(
                          'family',
                          'relationshipStatus',
                          e.target.value as RelationshipStatus
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-sm text-white"
                    >
                      <option value="single">Single</option>
                      <option value="partnered">Partnered</option>
                      <option value="married">Married</option>
                      <option value="divorced">Divorced</option>
                    </select>
                  ) : (
                    <p className="mt-1 text-sm font-medium capitalize text-white">
                      {resolved.attributes.family.relationshipStatus}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-slate-400">
                    Household Description
                  </label>
                  {editing && resolved.branch.depth > 0 ? (
                    <input
                      type="text"
                      value={resolved.attributes.family.householdSummary}
                      onChange={(e) =>
                        handleFieldOverride(
                          'family',
                          'householdSummary',
                          e.target.value
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-sm text-white"
                    />
                  ) : (
                    <p className="mt-1 text-sm text-slate-200">
                      {resolved.attributes.family.householdSummary}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                {resolved.attributes.family.members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#090C12] px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">
                        {member.name}
                      </p>
                      <p className="text-xs text-slate-400 capitalize">
                        {member.relation}
                        {member.occupationOrStage
                          ? ` · ${member.occupationOrStage}`
                          : ''}
                      </p>
                    </div>
                    {editing && resolved.branch.depth > 0 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMemberInBranch(member.id)}
                        title="Remove from this timeline"
                        className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {editing && resolved.branch.depth > 0 && (
                <form
                  onSubmit={handleAddMember}
                  className="mt-3 flex flex-wrap items-center gap-2 pt-2"
                >
                  <input
                    type="text"
                    placeholder="Add family member name"
                    value={newMemName}
                    onChange={(e) => setNewMemName(e.target.value)}
                    className="flex-1 min-w-[160px] rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white"
                  />
                  <select
                    value={newMemRel}
                    onChange={(e) =>
                      setNewMemRel(e.target.value as FamilyRelation)
                    }
                    className="rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="partner">Partner</option>
                    <option value="spouse">Spouse</option>
                    <option value="child">Child</option>
                    <option value="parent">Parent</option>
                    <option value="sibling">Sibling</option>
                    <option value="pet">Pet</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Role or note"
                    value={newMemNote}
                    onChange={(e) => setNewMemNote(e.target.value)}
                    className="flex-1 min-w-[140px] rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    Add Member
                  </button>
                </form>
              )}
            </div>

            {/* 5. ENVIRONMENT */}
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                  Home &amp; Environment
                </h3>
                {renderProvenanceLabel('environment.city')}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-slate-400">City</label>
                  {editing && resolved.branch.depth > 0 ? (
                    <input
                      type="text"
                      value={resolved.attributes.environment.city}
                      onChange={(e) =>
                        handleFieldOverride(
                          'environment',
                          'city',
                          e.target.value
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-sm text-white"
                    />
                  ) : (
                    <p className="mt-1 text-sm font-medium text-white">
                      {resolved.attributes.environment.city},{' '}
                      {resolved.attributes.environment.country}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-xs text-slate-400">Home</label>
                  {editing && resolved.branch.depth > 0 ? (
                    <input
                      type="text"
                      value={resolved.attributes.environment.housingType}
                      onChange={(e) =>
                        handleFieldOverride(
                          'environment',
                          'housingType',
                          e.target.value
                        )
                      }
                      className="mt-1 w-full rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-sm text-white"
                    />
                  ) : (
                    <p className="mt-1 text-sm text-slate-200">
                      {resolved.attributes.environment.housingType}
                    </p>
                  )}
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400">Daily Rhythm</label>
                <p className="mt-1 text-sm text-slate-300">
                  {resolved.attributes.environment.dailyRoutineSummary}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
