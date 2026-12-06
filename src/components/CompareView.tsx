import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { BranchId, MultiverseProfile } from '../architecture/types';
import { diffRealities, resolveReality } from '../architecture/resolver';
import { PortraitFrame } from './PortraitFrame';

interface CompareViewProps {
  profile: MultiverseProfile;
  initialBranchAId: BranchId;
}

export function CompareView({ profile, initialBranchAId }: CompareViewProps) {
  const branches = useMemo(() => Object.values(profile.branches), [profile]);
  const defaultB =
    branches.find((b) => b.id !== initialBranchAId && b.depth > 0)?.id ??
    branches[0]?.id ??
    profile.rootBranchId;

  const [branchAId, setBranchAId] = useState<BranchId>(
    profile.branches[initialBranchAId] ? initialBranchAId : profile.rootBranchId
  );
  const [branchBId, setBranchBId] = useState<BranchId>(defaultB);
  const [onlyDiffs, setOnlyDiffs] = useState(false);

  const resolvedA = useMemo(
    () => resolveReality(branchAId, profile),
    [branchAId, profile]
  );
  const resolvedB = useMemo(
    () => resolveReality(branchBId, profile),
    [branchBId, profile]
  );
  const diffs = useMemo(
    () => diffRealities(branchAId, branchBId, profile),
    [branchAId, branchBId, profile]
  );

  const visibleDiffs = onlyDiffs ? diffs.filter((d) => d.changed) : diffs;
  const changedCount = diffs.filter((d) => d.changed).length;

  const handleSwap = () => {
    setBranchAId(branchBId);
    setBranchBId(branchAId);
  };

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#101520] p-5">
        <div>
          <p className="text-xs font-medium text-sky-400">
            Side-by-side comparison · {changedCount} of {diffs.length} details
            differ
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-white">
            Compare Two Versions of {profile.subjectName}
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#090C12] p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setOnlyDiffs(false)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              !onlyDiffs
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Details ({diffs.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyDiffs(true)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              onlyDiffs
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Only Differences ({changedCount})
          </button>
        </div>
      </div>

      {/* Selector & Portrait Comparison Header */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-11">
        <div className="rounded-xl border border-slate-800 bg-[#101520] p-5 lg:col-span-5">
          <label className="block text-xs font-medium text-slate-400">
            First Timeline
          </label>
          <select
            value={branchAId}
            onChange={(e) => setBranchAId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-white"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PortraitFrame
              subjectName={profile.subjectName}
              branchName={resolvedA.branch.name}
              city={resolvedA.attributes.environment.city}
              appearance={resolvedA.attributes.appearance}
            />
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium capitalize text-emerald-400">
                  {resolvedA.attributes.status.lifeState}
                </p>
                <p className="mt-1 text-base font-semibold text-white">
                  {resolvedA.attributes.status.headline}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  {resolvedA.attributes.career.role} at{' '}
                  {resolvedA.attributes.career.organization}
                </p>
              </div>
              <p className="mt-4 text-xs font-mono tabular-nums text-slate-400">
                Likelihood:{' '}
                {Math.round(
                  resolvedA.attributes.status.quantumAmplitude * 100
                )}
                % · Family: {resolvedA.attributes.family.members.length}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center lg:col-span-1">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap timelines"
            className="rounded-lg border border-slate-700 bg-[#101520] p-3 text-slate-300 hover:border-sky-400 hover:text-white transition-colors"
          >
            <ArrowLeftRight className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#101520] p-5 lg:col-span-5">
          <label className="block text-xs font-medium text-slate-400">
            Second Timeline
          </label>
          <select
            value={branchBId}
            onChange={(e) => setBranchBId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-white"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PortraitFrame
              subjectName={profile.subjectName}
              branchName={resolvedB.branch.name}
              city={resolvedB.attributes.environment.city}
              appearance={resolvedB.attributes.appearance}
            />
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium capitalize text-amber-400">
                  {resolvedB.attributes.status.lifeState}
                </p>
                <p className="mt-1 text-base font-semibold text-white">
                  {resolvedB.attributes.status.headline}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  {resolvedB.attributes.career.role} at{' '}
                  {resolvedB.attributes.career.organization}
                </p>
              </div>
              <p className="mt-4 text-xs font-mono tabular-nums text-slate-400">
                Likelihood:{' '}
                {Math.round(
                  resolvedB.attributes.status.quantumAmplitude * 100
                )}
                % · Family: {resolvedB.attributes.family.members.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Diff Table */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101520]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-[#090C12] text-xs font-medium text-slate-400">
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">{resolvedA.branch.name}</th>
                <th className="px-5 py-3.5">{resolvedB.branch.name}</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {visibleDiffs.map((row) => (
                <tr key={row.field} className="hover:bg-slate-900/40">
                  <td className="px-5 py-3.5 align-top">
                    <p className="text-xs text-slate-500">{row.domain}</p>
                    <p className="font-medium text-white">{row.label}</p>
                  </td>
                  <td className="px-5 py-3.5 align-top text-slate-300">
                    {row.valueA}
                  </td>
                  <td className="px-5 py-3.5 align-top text-slate-200">
                    {row.valueB}
                  </td>
                  <td className="px-5 py-3.5 align-top text-xs whitespace-nowrap">
                    {row.changed ? (
                      <span className="text-amber-400">Different</span>
                    ) : (
                      <span className="text-slate-500">Same</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
