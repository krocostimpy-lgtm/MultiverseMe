import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GitBranch,
  Play,
  RotateCcw,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BranchId,
  DecisionNode,
  MultiverseProfile,
} from '../architecture/types';
import { getLeafBranches, resolveReality } from '../architecture/resolver';
import { PortraitFrame } from './PortraitFrame';
import { soundEngine } from '../utils/sound';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY';

interface GameViewProps {
  profile: MultiverseProfile;
  selectedBranchId: BranchId;
  onSelectBranch: (branchId: BranchId) => void;
  onOpenForkModal: (parentBranchId: BranchId) => void;
  onSwitchTab: (tab: 'wholeTree' | 'tree' | 'compare' | 'architecture') => void;
  onCreateBlankProfile: (name: string) => void;
}

export function GameView({
  profile,
  selectedBranchId,
  onSelectBranch,
  onOpenForkModal,
  onSwitchTab,
  onCreateBlankProfile,
}: GameViewProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [currentBranchId, setCurrentBranchId] = useState<BranchId>(
    profile.rootBranchId
  );
  const [visitedBranches, setVisitedBranches] = useState<Set<BranchId>>(
    () => new Set([profile.rootBranchId])
  );
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [lastSplitMessage, setLastSplitMessage] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [showCustomStarter, setShowCustomStarter] = useState(false);

  const totalBranches = Object.keys(profile.branches).length;
  const leafBranches = useMemo(() => getLeafBranches(profile), [profile]);

  const resolved = useMemo(
    () => resolveReality(currentBranchId, profile),
    [currentBranchId, profile]
  );

  // Decision node occurring ON the current branch (if any)
  const activeDecision: DecisionNode | undefined = useMemo(() => {
    return Object.values(profile.decisionNodes).find(
      (dn) => dn.parentBranchId === currentBranchId
    );
  }, [profile.decisionNodes, currentBranchId]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleStartGame = () => {
    soundEngine.playQuantumSplit();
    setCurrentBranchId(profile.rootBranchId);
    onSelectBranch(profile.rootBranchId);
    setVisitedBranches(new Set([profile.rootBranchId]));
    setLastSplitMessage(null);
    setPhase('PLAYING');
  };

  const handleChooseOption = (targetBranchId: BranchId, label: string) => {
    soundEngine.playQuantumSplit();
    setCurrentBranchId(targetBranchId);
    onSelectBranch(targetBranchId);
    setVisitedBranches((prev) => new Set([...prev, targetBranchId]));
    setLastSplitMessage(
      `You stepped into "${label}". The other option didn't disappear—it branched into a parallel timeline you can visit anytime below.`
    );

    const hasNextDecision = Object.values(profile.decisionNodes).some(
      (dn) => dn.parentBranchId === targetBranchId
    );
    setPhase(hasNextDecision ? 'PLAYING' : 'ROUND_SUMMARY');
  };

  const handleQuantumJump = (branchId: BranchId) => {
    soundEngine.playJumpReality();
    setCurrentBranchId(branchId);
    onSelectBranch(branchId);
    setVisitedBranches((prev) => new Set([...prev, branchId]));
    setLastSplitMessage(null);
    const hasNextDecision = Object.values(profile.decisionNodes).some(
      (dn) => dn.parentBranchId === branchId
    );
    setPhase(hasNextDecision ? 'PLAYING' : 'ROUND_SUMMARY');
  };

  const handleStepBack = () => {
    if (resolved.branch.parentBranchId) {
      handleQuantumJump(resolved.branch.parentBranchId);
    }
  };

  // Sync if user creates a new branch from the Fork modal while in GameView
  useEffect(() => {
    if (
      selectedBranchId !== currentBranchId &&
      profile.branches[selectedBranchId] &&
      phase !== 'TITLE_MENU'
    ) {
      setCurrentBranchId(selectedBranchId);
      setVisitedBranches((prev) => new Set([...prev, selectedBranchId]));
    }
  }, [selectedBranchId, currentBranchId, profile.branches, phase]);

  // PC keyboard controls (1-9 for options, R to restart, M to mute)
  useEffect(() => {
    if (phase === 'TITLE_MENU') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      } else if (e.key.toLowerCase() === 'r') {
        handleStartGame();
      } else if (activeDecision && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = activeDecision.options[idx];
        if (opt) {
          handleChooseOption(opt.resultingBranchId, opt.label);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (phase === 'TITLE_MENU') {
    return (
      <section className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#101520] p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-medium text-sky-400">
                Interactive Many-Worlds Story &amp; Timeline Builder
              </p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl text-balance">
                See who you become on every path you didn’t take.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                Play through pivotal life crossroads where every choice splits
                your story into parallel realities. Watch how your appearance,
                career, family, and home stay the same where paths overlap—and
                transform where they diverge.
              </p>

              {/* Simple 3-step guide */}
              <div className="mt-7 grid grid-cols-1 gap-4 border-t border-slate-800 pt-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-mono text-sky-400">STEP 1</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Face a Crossroads
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Start at an early life moment and pick which choice to
                    follow first.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono text-sky-400">STEP 2</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Watch Worlds Split
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    The unchosen option keeps living in parallel—nothing is
                    erased.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono text-sky-400">STEP 3</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Build Your Own Life
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Add your own decisions anytime, or start a blank story with
                    your own name.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleStartGame}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4" />
                  Play {profile.subjectName}’s Story
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomStarter((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#090C12] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <UserPlus className="h-4 w-4 text-sky-400" />
                  Create My Own Story
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchTab('wholeTree')}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  See Whole Tree
                </button>
              </div>

              {showCustomStarter && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onCreateBlankProfile(customName.trim() || 'My Story');
                  }}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#090C12] p-3"
                >
                  <input
                    type="text"
                    placeholder="Enter your name..."
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="flex-1 min-w-[180px] rounded-md border border-slate-700 bg-[#101520] px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-sky-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    Start Blank Multiverse
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right 5 cols: Click any alternate self to jump right in */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
              <span>Preview: {profile.subjectName}’s Alternate Selves</span>
              <span>Click any portrait to jump there</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {leafBranches.slice(0, 4).map((branch) => {
                const r = resolveReality(branch.id, profile);
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => handleQuantumJump(branch.id)}
                    className="group text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl"
                  >
                    <PortraitFrame
                      subjectName={profile.subjectName}
                      branchName={branch.name}
                      city={r.attributes.environment.city}
                      appearance={r.attributes.appearance}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-8">
      {/* Friendly Game Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#101520] px-5 py-3">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <span className="text-slate-400">Currently living: </span>
            <span className="font-semibold text-white">
              {resolved.branch.name}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Worlds visited: </span>
            <span className="font-mono font-medium tabular-nums text-sky-300">
              {visitedBranches.size} of {totalBranches}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Path likelihood: </span>
            <span className="font-mono font-medium tabular-nums text-amber-300">
              {Math.round(resolved.attributes.status.quantumAmplitude * 100)}%
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {resolved.branch.parentBranchId && (
            <button
              type="button"
              onClick={handleStepBack}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back One Step
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-sky-400" />
            )}
            {muted ? 'Sound Off' : 'Sound On'}
          </button>
          <button
            type="button"
            onClick={handleStartGame}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Start Over
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left / Main Stage */}
        <div className="space-y-6 lg:col-span-7">
          {lastSplitMessage && (
            <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 px-4 py-3 text-sm text-sky-200">
              {lastSplitMessage}
            </div>
          )}

          {activeDecision && phase === 'PLAYING' ? (
            <div className="rounded-xl border border-slate-800 bg-[#101520] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums text-sky-400">
                  Year {activeDecision.year} · Age {activeDecision.ageAtDecision}
                </span>
                <span>
                  Click a choice or press 1–{activeDecision.options.length}
                </span>
              </div>

              <h2 className="mt-2.5 text-2xl font-semibold text-white text-balance">
                {activeDecision.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {activeDecision.context}
              </p>

              {/* Visual Split Diagram */}
              <div className="my-5 rounded-lg border border-slate-800 bg-[#090C12] p-4">
                <p className="text-xs text-slate-400">
                  Both possibilities branch outward from this moment:
                </p>
                <svg
                  viewBox="0 0 560 92"
                  className="mt-2 h-20 w-full"
                  aria-label="Timeline split diagram"
                >
                  <line
                    x1="16"
                    y1="46"
                    x2="170"
                    y2="46"
                    stroke="#64748B"
                    strokeWidth="2"
                  />
                  <circle cx="170" cy="46" r="5.5" fill="#38BDF8" />
                  {activeDecision.options.map((opt, idx) => {
                    const total = activeDecision.options.length;
                    const yTarget =
                      total === 1
                        ? 46
                        : 20 + (idx * 52) / Math.max(1, total - 1);
                    const strokeColor = opt.isObserved ? '#10B981' : '#F59E0B';
                    return (
                      <g key={opt.id}>
                        <path
                          d={`M 170 46 C 245 46, 265 ${yTarget}, 340 ${yTarget}`}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth="2"
                        />
                        <circle
                          cx="340"
                          cy={yTarget}
                          r="4.5"
                          fill={strokeColor}
                        />
                        <text
                          x="354"
                          y={yTarget + 4}
                          fill="#E2E8F0"
                          fontSize="11"
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          Path {idx + 1} ({Math.round(opt.quantumWeight * 100)}
                          %) · {opt.isObserved ? 'Original' : 'Alternate'}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="space-y-3">
                {activeDecision.options.map((opt, idx) => {
                  const targetBranch = profile.branches[opt.resultingBranchId];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleChooseOption(opt.resultingBranchId, opt.label)
                      }
                      className="group flex w-full items-start justify-between gap-4 rounded-xl border border-slate-700/90 bg-[#090C12] p-4 text-left hover:border-sky-400 hover:bg-slate-900/80 transition-colors"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-sky-400">
                            Option {idx + 1}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span
                            className={
                              opt.isObserved
                                ? 'text-emerald-400'
                                : 'text-amber-400'
                            }
                          >
                            {opt.isObserved
                              ? 'Original Path'
                              : 'Alternate Reality'}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="font-mono tabular-nums text-slate-400">
                            {Math.round(opt.quantumWeight * 100)}% chance
                          </span>
                        </div>
                        <p className="mt-1.5 text-base font-semibold text-white group-hover:text-sky-300 transition-colors">
                          {opt.label}
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          {opt.summary}
                        </p>
                        {targetBranch && (
                          <p className="mt-2 text-xs text-slate-500">
                            Leads to: {targetBranch.name}
                          </p>
                        )}
                      </div>
                      <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-slate-500 group-hover:text-sky-400 transition-colors" />
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <span className="text-xs text-slate-400">
                  Want to invent a totally different choice at this moment?
                </span>
                <button
                  type="button"
                  onClick={() => onOpenForkModal(currentBranchId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-sky-300 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Add Your Own Choice
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-[#101520] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={
                    resolved.attributes.status.isObservedReality
                      ? 'font-medium text-emerald-400'
                      : 'font-medium text-amber-400'
                  }
                >
                  {resolved.attributes.status.isObservedReality
                    ? 'Original Reality (Present Day)'
                    : 'Alternate Reality (Present Day)'}
                </span>
                <span className="font-mono text-slate-400 tabular-nums">
                  2026 · Age {resolved.attributes.appearance.age}
                </span>
              </div>

              <h2 className="mt-2.5 text-2xl font-semibold text-white">
                {resolved.branch.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {resolved.branch.divergenceSummary}
              </p>

              {/* How you got here */}
              <div className="mt-6 border-t border-slate-800 pt-4">
                <p className="text-xs font-medium text-slate-400">
                  How this timeline unfolded (click any step to revisit)
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                  {resolved.lineage.map((b, idx) => (
                    <span key={b.id} className="inline-flex items-center gap-2">
                      {idx > 0 && (
                        <span className="text-slate-600" aria-hidden="true">
                          →
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleQuantumJump(b.id)}
                        className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                          b.id === resolved.branch.id
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-slate-800/80 text-slate-300 hover:text-white'
                        }`}
                      >
                        {b.name}
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Key Life Events */}
              <div className="mt-6 border-t border-slate-800 pt-4">
                <p className="text-xs font-medium text-slate-400">
                  Key moments along this path
                </p>
                <div className="mt-3 space-y-3">
                  {resolved.events.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No life events recorded yet on this timeline. Click
                      “Add Future Crossroads” below or visit the Life Map to
                      add milestones.
                    </p>
                  ) : (
                    resolved.events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start gap-4 border-b border-slate-800/60 pb-3 last:border-b-0 last:pb-0"
                      >
                        <span className="w-14 shrink-0 font-mono text-xs tabular-nums text-sky-400">
                          {ev.year}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-white">
                            {ev.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {ev.description}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => onOpenForkModal(currentBranchId)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Add Future Crossroads
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchTab('compare')}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
                >
                  Compare With Another Me
                </button>
                <button
                  type="button"
                  onClick={handleStartGame}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Play Again
                </button>
              </div>
            </div>
          )}

          {/* Friendly Switcher for Parallel Worlds */}
          <div className="rounded-xl border border-slate-800 bg-[#101520] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-300">
                Jump to any parallel timeline
              </p>
              <span className="text-xs text-slate-500">
                Click any world to step into it
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.values(profile.branches).map((b) => {
                const isActive = b.id === currentBranchId;
                const isVisited = visitedBranches.has(b.id);
                const r = resolveReality(b.id, profile);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleQuantumJump(b.id)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                      isActive
                        ? 'border-sky-400 bg-sky-500/10 text-white'
                        : 'border-slate-800 bg-[#090C12] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{b.name}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {r.attributes.environment.city} ·{' '}
                        {r.attributes.career.role}
                      </p>
                    </div>
                    <span className="ml-2 shrink-0 font-mono text-[11px] text-slate-400">
                      {isActive ? 'Here' : isVisited ? 'Visited' : 'Unvisited'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Stage: Who You Are in This Reality */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-slate-800 bg-[#101520] p-5">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
              <span>Who you are in this world</span>
              <button
                type="button"
                onClick={() => onSwitchTab('compare')}
                className="text-sky-400 hover:text-sky-300"
              >
                Compare →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-5 lg:grid-cols-1 xl:grid-cols-5">
              <div className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
                <PortraitFrame
                  subjectName={profile.subjectName}
                  branchName={resolved.branch.name}
                  city={resolved.attributes.environment.city}
                  appearance={resolved.attributes.appearance}
                />
              </div>
              <div className="flex flex-col justify-between sm:col-span-3 lg:col-span-1 xl:col-span-3">
                <div>
                  <p className="text-xs font-medium capitalize text-sky-400">
                    Status: {resolved.attributes.status.lifeState}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-white">
                    {resolved.attributes.status.headline}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {resolved.attributes.status.wellbeingNote}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-800 pt-3">
                  <p className="text-xs font-medium text-slate-400">
                    What You Look Like
                  </p>
                  <dl className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Hair</dt>
                      <dd className="text-right text-slate-200">
                        {resolved.attributes.appearance.hair}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Glasses</dt>
                      <dd className="text-right text-slate-200">
                        {resolved.attributes.appearance.eyewear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Style</dt>
                      <dd className="text-right text-slate-200">
                        {resolved.attributes.appearance.attire}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-400">Career</span>
                  <span className="text-[11px] text-slate-500">
                    From {resolved.provenance['career.role']?.sourceBranchName}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-white">
                  {resolved.attributes.career.role} ·{' '}
                  {resolved.attributes.career.organization}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {resolved.attributes.career.dailyFocus}
                </p>
              </div>

              <div className="border-t border-slate-800/80 pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-400">
                    Family ({resolved.attributes.family.members.length})
                  </span>
                  <span className="text-slate-500 capitalize">
                    {resolved.attributes.family.relationshipStatus}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  {resolved.attributes.family.householdSummary}
                </p>
                <div className="mt-2 space-y-1.5">
                  {resolved.attributes.family.members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-200">
                        {m.name}
                      </span>
                      <span className="text-slate-400 capitalize">
                        {m.relation}
                        {m.birthYear ? ` · b.${m.birthYear}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-800/80 pt-3">
                <p className="text-xs font-medium text-slate-400">
                  Home &amp; City
                </p>
                <p className="mt-1 text-sm font-medium text-white">
                  {resolved.attributes.environment.city},{' '}
                  {resolved.attributes.environment.country}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {resolved.attributes.environment.housingType}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
