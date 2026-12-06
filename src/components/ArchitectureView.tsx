import { useMemo, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Sparkles } from 'lucide-react';
import type { BranchId, MultiverseProfile } from '../architecture/types';
import { resolveReality } from '../architecture/resolver';
import {
  POSTGRES_DDL_SPEC,
  TYPESCRIPT_SCHEMA_SPEC,
} from '../architecture/schemaExport';

interface ArchitectureViewProps {
  profile: MultiverseProfile;
  selectedBranchId: BranchId;
  onSelectBranch: (branchId: BranchId) => void;
  onResetDemo: () => void;
  onCreateBlankProfile: (name: string) => void;
}

type SpecTab = 'typescript' | 'postgres' | 'json';

export function ArchitectureView({
  profile,
  selectedBranchId,
  onSelectBranch,
  onResetDemo,
  onCreateBlankProfile,
}: ArchitectureViewProps) {
  const [specTab, setSpecTab] = useState<SpecTab>('typescript');
  const [copied, setCopied] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');

  const resolved = useMemo(
    () => resolveReality(selectedBranchId, profile),
    [selectedBranchId, profile]
  );

  const specText = useMemo(() => {
    if (specTab === 'typescript') return TYPESCRIPT_SCHEMA_SPEC;
    if (specTab === 'postgres') return POSTGRES_DDL_SPEC;
    return JSON.stringify(profile, null, 2);
  }, [specTab, profile]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(specText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${profile.id}.multiverse.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-6 py-8">
      {/* Architecture Header & Profile Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#101520] p-6">
        <div>
          <p className="text-xs font-mono text-sky-400">
            COPY-ON-WRITE DELTA TREE · DETERMINISTIC INHERITANCE MODEL
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-white">
            Multiverse Me Data Architecture
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Branches store only sparse attribute diffs and keyed collection
            patches (<code className="text-slate-200">upsert</code> /{' '}
            <code className="text-slate-200">removeIds</code>) relative to their{' '}
            <code className="text-slate-200">parentBranchId</code>. Resolving a
            reality folds overrides from root to leaf.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Your name for blank universe..."
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-xs text-white placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={() => {
              onCreateBlankProfile(newProfileName.trim() || 'My Multiverse');
              setNewProfileName('');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            New Blank Profile
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Demo
          </button>
        </div>
      </div>

      {/* Entity Relationship Overview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {[
          {
            title: '1. MultiverseProfile',
            key: 'baseline: TimelineAttributes',
            desc: 'Stores subject identity, birthYear, and starting reality before any recorded divergence.',
          },
          {
            title: '2. DecisionNode',
            key: 'parentBranchId + options[]',
            desc: 'Models a life crossroads at a specific year and age, spawning 2+ quantum outcomes.',
          },
          {
            title: '3. TimelineBranch',
            key: 'materializedPath + overrides',
            desc: 'Points to parentBranchId and originDecisionNodeId; stores sparse diffs for status, appearance, career, family, environment.',
          },
          {
            title: '4. resolveReality()',
            key: 'lineage fold → provenance',
            desc: 'Walks root → branch top-down, merges patches, and tags every field with its originating branch.',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-slate-800 bg-[#101520] p-4"
          >
            <p className="text-sm font-semibold text-white">{card.title}</p>
            <p className="mt-1 font-mono text-[11px] text-sky-400">
              {card.key}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {card.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Live Lineage Resolution Trace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-800 bg-[#101520] p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs font-mono text-slate-400">
                LIVE INHERITANCE TRACE
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-white">
                Lineage Deltas (Root → Target)
              </h2>
            </div>
            <select
              value={selectedBranchId}
              onChange={(e) => onSelectBranch(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs text-white"
            >
              {Object.values(profile.branches).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 space-y-4">
            {resolved.lineage.map((hop, idx) => (
              <div
                key={hop.id}
                className="rounded-lg border border-slate-800 bg-[#090C12] p-4"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-sky-400">
                    HOP {idx} · DEPTH {hop.depth} · {hop.name}
                  </span>
                  <span className="text-slate-500">{hop.id}</span>
                </div>
                <pre className="mt-2 max-h-48 overflow-auto text-[11px] leading-relaxed text-slate-300">
                  {idx === 0
                    ? JSON.stringify(
                        {
                          baselineKeys: Object.keys(profile.baseline),
                          overrides: hop.overrides,
                        },
                        null,
                        2
                      )
                    : JSON.stringify(hop.overrides, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>

        {/* Schema Specs & Export */}
        <div className="rounded-xl border border-slate-800 bg-[#101520] p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090C12] p-1">
              {(
                [
                  ['typescript', 'TypeScript'],
                  ['postgres', 'PostgreSQL DDL'],
                  ['json', 'Live JSON'],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setSpecTab(tabId)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    specTab === tabId
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
            </div>
          </div>

          <pre className="mt-4 max-h-[540px] overflow-auto rounded-lg border border-slate-800 bg-[#090C12] p-4 text-[11px] leading-relaxed text-slate-200">
            {specText}
          </pre>
        </div>
      </div>
    </section>
  );
}
