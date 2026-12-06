import { useMemo, useState } from 'react';
import {
  Edit3,
  GitBranch,
  Maximize2,
  Play,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  BranchId,
  MultiverseProfile,
  TimelineBranch,
} from '../architecture/types';
import { getChildBranches, resolveReality } from '../architecture/resolver';
import { PortraitFrame } from './PortraitFrame';

interface MultiverseTreeViewProps {
  profile: MultiverseProfile;
  selectedBranchId: BranchId;
  onSelectBranch: (branchId: BranchId) => void;
  onOpenForkModal: (parentBranchId: BranchId) => void;
  onJumpToGame: (branchId: BranchId) => void;
  onEditInLifeMap: (branchId: BranchId) => void;
}

interface TreeNodeLayout {
  branch: TimelineBranch;
  x: number;
  y: number;
  parentX?: number;
  parentY?: number;
  isLeaf: boolean;
  subtreeWeight: number;
}

function buildTreeLayout(
  profile: MultiverseProfile,
  width: number,
  height: number
): TreeNodeLayout[] {
  const root = profile.branches[profile.rootBranchId];
  if (!root) return [];

  const maxDepth = Math.max(
    1,
    ...Object.values(profile.branches).map((b) => b.depth)
  );

  // Measure leaf count per subtree for balanced canopy spacing
  const weightCache = new Map<BranchId, number>();
  const getWeight = (branchId: BranchId): number => {
    if (weightCache.has(branchId)) return weightCache.get(branchId)!;
    const children = getChildBranches(branchId, profile);
    const w =
      children.length === 0
        ? 1
        : children.reduce((sum, c) => sum + getWeight(c.id), 0);
    weightCache.set(branchId, w);
    return w;
  };
  getWeight(root.id);

  const bottomY = height - 96;
  const topY = 92;
  const levelHeight = (bottomY - topY) / Math.max(1, maxDepth);

  const results: TreeNodeLayout[] = [];

  const assign = (
    branch: TimelineBranch,
    minX: number,
    maxX: number,
    parentX?: number,
    parentY?: number
  ) => {
    const children = getChildBranches(branch.id, profile).sort((a, b) =>
      a.materializedPath.localeCompare(b.materializedPath)
    );
    const x = (minX + maxX) / 2;
    const y = bottomY - branch.depth * levelHeight;

    results.push({
      branch,
      x,
      y,
      parentX,
      parentY,
      isLeaf: children.length === 0,
      subtreeWeight: weightCache.get(branch.id) ?? 1,
    });

    if (children.length > 0) {
      const totalWeight = children.reduce(
        (sum, c) => sum + (weightCache.get(c.id) ?? 1),
        0
      );
      let cursorX = minX;
      const span = maxX - minX;

      for (const child of children) {
        const w = weightCache.get(child.id) ?? 1;
        const childSpan = (w / totalWeight) * span;
        assign(child, cursorX, cursorX + childSpan, x, y);
        cursorX += childSpan;
      }
    }
  };

  assign(root, 90, width - 90);
  return results;
}

export function MultiverseTreeView({
  profile,
  selectedBranchId,
  onSelectBranch,
  onOpenForkModal,
  onJumpToGame,
  onEditInLifeMap,
}: MultiverseTreeViewProps) {
  const [zoom, setZoom] = useState(1);
  const [hoveredBranchId, setHoveredBranchId] = useState<BranchId | null>(null);

  const activeBranchId = hoveredBranchId ?? selectedBranchId;
  const resolved = useMemo(
    () => resolveReality(selectedBranchId, profile),
    [selectedBranchId, profile]
  );

  const activeLineageIds = useMemo(() => {
    const r = resolveReality(activeBranchId, profile);
    return new Set(r.lineage.map((b) => b.id));
  }, [activeBranchId, profile]);

  const leafCount = useMemo(
    () =>
      Object.values(profile.branches).filter(
        (b) => getChildBranches(b.id, profile).length === 0
      ).length,
    [profile]
  );

  const canvasWidth = Math.max(920, leafCount * 220);
  const canvasHeight = 620;

  const layoutNodes = useMemo(
    () => buildTreeLayout(profile, canvasWidth, canvasHeight),
    [profile, canvasWidth, canvasHeight]
  );

  const rootNode = layoutNodes.find((n) => n.branch.depth === 0);

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-6 py-8">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#101520] p-5">
        <div>
          <p className="text-xs font-medium text-sky-400">
            Whole Multiverse Overview · Roots are your starting self, branches
            are alternate timelines
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-white">
            {profile.subjectName}’s Tree of Realities
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090C12] p-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-mono tabular-nums text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenForkModal(selectedBranchId)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <GitBranch className="h-3.5 w-3.5" />
            Grow New Branch
          </button>
        </div>
      </div>

      {/* Main Layout: Organic Tree Canopy + Selected Reality Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Full-Tree Canvas */}
        <div className="rounded-xl border border-slate-800 bg-[#0B1019] p-4 lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Original Path
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
                Alternate Branch
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-sky-400" />
                Selected Timeline
              </span>
            </div>
            <span>
              {Object.keys(profile.branches).length} branches ·{' '}
              {Object.keys(profile.decisionNodes).length} decision knots
            </span>
          </div>

          <div className="overflow-auto rounded-lg border border-slate-800/80 bg-gradient-to-b from-[#0C1322] via-[#0A0F18] to-[#120F0D]">
            <svg
              width={canvasWidth * zoom}
              height={canvasHeight * zoom}
              viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
              className="mx-auto block"
            >
              <defs>
                <radialGradient id="canopyGlow" cx="50%" cy="28%" r="55%">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.10" />
                  <stop offset="55%" stopColor="#10B981" stopOpacity="0.05" />
                  <stop offset="100%" stopColor="#090C12" stopOpacity="0" />
                </radialGradient>
                <clipPath id="avatarClip">
                  <circle cx="0" cy="0" r="18" />
                </clipPath>
              </defs>

              {/* Soft atmospheric canopy halo */}
              <rect
                x="0"
                y="0"
                width={canvasWidth}
                height={canvasHeight}
                fill="url(#canopyGlow)"
              />

              {/* Ground horizon & spreading roots below the trunk */}
              {rootNode && (
                <g opacity="0.85">
                  <line
                    x1="40"
                    y1={rootNode.y + 38}
                    x2={canvasWidth - 40}
                    y2={rootNode.y + 38}
                    stroke="#3E2D22"
                    strokeWidth="1.5"
                    strokeDasharray="4 6"
                  />
                  {/* Organic root tendrils */}
                  {[-120, -65, -22, 22, 65, 120].map((offset, i) => (
                    <path
                      key={i}
                      d={`M ${rootNode.x} ${rootNode.y + 12} C ${
                        rootNode.x + offset * 0.35
                      } ${rootNode.y + 34}, ${rootNode.x + offset * 0.75} ${
                        rootNode.y + 42
                      }, ${rootNode.x + offset} ${rootNode.y + 68}`}
                      fill="none"
                      stroke="#5C4433"
                      strokeWidth={Math.max(1.5, 5 - Math.abs(offset) / 30)}
                      strokeLinecap="round"
                    />
                  ))}
                  {/* Main base trunk */}
                  <path
                    d={`M ${rootNode.x - 10} ${rootNode.y + 36} Q ${
                      rootNode.x - 6
                    } ${rootNode.y + 16}, ${rootNode.x} ${rootNode.y} Q ${
                      rootNode.x + 6
                    } ${rootNode.y + 16}, ${rootNode.x + 10} ${
                      rootNode.y + 36
                    } Z`}
                    fill="#6B4F3B"
                  />
                </g>
              )}

              {/* Tapered Wooden & Luminous Branches */}
              {layoutNodes.map((node) => {
                if (
                  node.parentX === undefined ||
                  node.parentY === undefined
                ) {
                  return null;
                }
                const r = resolveReality(node.branch.id, profile);
                const isObserved = r.attributes.status.isObservedReality;
                const inLineage = activeLineageIds.has(node.branch.id);
                const strokeWidth = Math.max(
                  3.5,
                  13 - node.branch.depth * 3.5
                );
                const midY = (node.parentY + node.y) / 2;
                const d = `M ${node.parentX} ${node.parentY} C ${node.parentX} ${midY}, ${node.x} ${midY}, ${node.x} ${node.y}`;

                const branchColor = inLineage
                  ? '#38BDF8'
                  : isObserved
                  ? '#10B981'
                  : '#8B684E';

                return (
                  <g key={`limb_${node.branch.id}`}>
                    {/* Outer bark base */}
                    <path
                      d={d}
                      fill="none"
                      stroke="#3A2B20"
                      strokeWidth={strokeWidth + 4}
                      strokeLinecap="round"
                    />
                    {/* Living timeline sap/vein */}
                    <path
                      d={d}
                      fill="none"
                      stroke={branchColor}
                      strokeOpacity={inLineage ? 0.95 : 0.75}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      className="transition-all duration-150"
                    />
                  </g>
                );
              })}

              {/* Decision Knots & Canopy Leaves */}
              {layoutNodes.map((node) => {
                const { branch, x, y, isLeaf } = node;
                const r = resolveReality(branch.id, profile);
                const isSelected = branch.id === selectedBranchId;
                const isObserved = r.attributes.status.isObservedReality;
                const inLineage = activeLineageIds.has(branch.id);
                const decision = branch.originDecisionNodeId
                  ? profile.decisionNodes[branch.originDecisionNodeId]
                  : undefined;

                const ringColor = isSelected
                  ? '#38BDF8'
                  : isObserved
                  ? '#10B981'
                  : '#F59E0B';

                return (
                  <g
                    key={branch.id}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => onSelectBranch(branch.id)}
                    onMouseEnter={() => setHoveredBranchId(branch.id)}
                    onMouseLeave={() => setHoveredBranchId(null)}
                    className="cursor-pointer"
                  >
                    {/* Leaf Canopy Halo for outer branches */}
                    {isLeaf && (
                      <path
                        d="M 0 -54 C 44 -48, 66 -12, 46 20 C 30 42, -30 42, -46 20 C -66 -12, -44 -48, 0 -54 Z"
                        fill={
                          isSelected
                            ? 'rgba(56, 189, 248, 0.16)'
                            : isObserved
                            ? 'rgba(16, 185, 129, 0.14)'
                            : 'rgba(245, 158, 11, 0.12)'
                        }
                        stroke={ringColor}
                        strokeOpacity={isSelected ? 0.9 : 0.45}
                        strokeWidth={isSelected ? 1.75 : 1}
                      />
                    )}

                    {/* Branch Knot / Medallion */}
                    <circle
                      r={isLeaf ? 21 : 14}
                      fill="#0F172A"
                      stroke={ringColor}
                      strokeWidth={isSelected || inLineage ? 2.5 : 1.5}
                    />

                    {/* Portrait inside leaf or year inside knot */}
                    {isLeaf && r.attributes.appearance.portraitUrl ? (
                      <image
                        href={r.attributes.appearance.portraitUrl}
                        x="-18"
                        y="-18"
                        width="36"
                        height="36"
                        preserveAspectRatio="xMidYMin slice"
                        clipPath="url(#avatarClip)"
                      />
                    ) : (
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {decision ? decision.year : profile.birthYear + 24}
                      </text>
                    )}

                    {/* Label beside / above node */}
                    <g
                      transform={`translate(0, ${
                        isLeaf ? -64 : branch.depth === 0 ? 48 : 28
                      })`}
                    >
                      <rect
                        x="-88"
                        y="-14"
                        width="176"
                        height={isLeaf ? 34 : 24}
                        rx="6"
                        fill="#090C12"
                        fillOpacity="0.92"
                        stroke={isSelected ? '#38BDF8' : '#1E293B'}
                        strokeWidth="1"
                      />
                      <text
                        y={isLeaf ? 0 : 2}
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {branch.name.length > 24
                          ? `${branch.name.slice(0, 23)}…`
                          : branch.name}
                      </text>
                      {isLeaf && (
                        <text
                          y="13"
                          textAnchor="middle"
                          fill="#94A3B8"
                          fontSize="9.5"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          {r.attributes.environment.city} ·{' '}
                          {r.attributes.career.role.length > 16
                            ? `${r.attributes.career.role.slice(0, 15)}…`
                            : r.attributes.career.role}
                        </text>
                      )}
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right 4 cols: Selected Branch Snapshot */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-slate-800 bg-[#101520] p-5">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span
                className={
                  resolved.attributes.status.isObservedReality
                    ? 'font-medium text-emerald-400'
                    : 'font-medium text-amber-400'
                }
              >
                {resolved.attributes.status.isObservedReality
                  ? 'Original Path'
                  : 'Alternate Branch'}
              </span>
              <span className="font-mono tabular-nums text-slate-400">
                {Math.round(resolved.attributes.status.quantumAmplitude * 100)}%
                likelihood
              </span>
            </div>

            <PortraitFrame
              subjectName={profile.subjectName}
              branchName={resolved.branch.name}
              city={resolved.attributes.environment.city}
              appearance={resolved.attributes.appearance}
              aspectClass="aspect-[4/3]"
            />

            <h2 className="mt-4 text-lg font-semibold text-white">
              {resolved.branch.name}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {resolved.attributes.status.headline}
            </p>

            <dl className="mt-4 space-y-2 border-t border-slate-800 pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Career</dt>
                <dd className="text-right font-medium text-slate-200">
                  {resolved.attributes.career.role}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Location</dt>
                <dd className="text-right text-slate-200">
                  {resolved.attributes.environment.city},{' '}
                  {resolved.attributes.environment.country}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Family</dt>
                <dd className="text-right text-slate-200 capitalize">
                  {resolved.attributes.family.relationshipStatus} ·{' '}
                  {resolved.attributes.family.members.length} members
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Look</dt>
                <dd className="text-right text-slate-300 max-w-[65%] truncate">
                  {resolved.attributes.appearance.attire}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-col gap-2 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => onJumpToGame(resolved.branch.id)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
              >
                <Play className="h-3.5 w-3.5" />
                Step Into This Reality
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onEditInLifeMap(resolved.branch.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => onOpenForkModal(resolved.branch.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-sky-300 hover:border-sky-500 transition-colors"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Grow Branch
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
