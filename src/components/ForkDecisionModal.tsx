import { useState, type FormEvent } from 'react';
import { GitBranch, X } from 'lucide-react';
import type {
  AccentTone,
  BranchId,
  BranchOverrides,
  EmploymentType,
  LifeState,
  MultiverseProfile,
  RelationshipStatus,
} from '../architecture/types';
import {
  resolveReality,
  type CreateBranchForkInput,
} from '../architecture/resolver';

interface ForkDecisionModalProps {
  profile: MultiverseProfile;
  initialParentBranchId: BranchId;
  onClose: () => void;
  onCreateFork: (input: CreateBranchForkInput) => void;
}

export function ForkDecisionModal({
  profile,
  initialParentBranchId,
  onClose,
  onCreateFork,
}: ForkDecisionModalProps) {
  const [parentBranchId, setParentBranchId] = useState<BranchId>(
    initialParentBranchId
  );
  const parentResolved = resolveReality(parentBranchId, profile);
  const baseAttr = parentResolved.attributes;

  const [decisionTitle, setDecisionTitle] = useState('');
  const [decisionYear, setDecisionYear] = useState(2025);
  const [decisionContext, setDecisionContext] = useState('');
  const [optionLabel, setOptionLabel] = useState('');
  const [branchName, setBranchName] = useState('');
  const [quantumWeight, setQuantumWeight] = useState(0.25);

  const [lifeState, setLifeState] = useState<LifeState>(baseAttr.status.lifeState);
  const [headline, setHeadline] = useState('');
  const [overrideAppearance, setOverrideAppearance] = useState(true);
  const [hair, setHair] = useState('');
  const [eyewear, setEyewear] = useState('');
  const [attire, setAttire] = useState('');
  const [accentTone, setAccentTone] = useState<AccentTone>('sky');

  const [overrideCareer, setOverrideCareer] = useState(true);
  const [role, setRole] = useState('');
  const [organization, setOrganization] = useState('');
  const [industry, setIndustry] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    baseAttr.career.employmentType
  );

  const [overrideFamily, setOverrideFamily] = useState(false);
  const [relationshipStatus, setRelationshipStatus] =
    useState<RelationshipStatus>(baseAttr.family.relationshipStatus);
  const [householdSummary, setHouseholdSummary] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState<
    'partner' | 'spouse' | 'child' | 'pet'
  >('partner');

  const [city, setCity] = useState('');
  const [housingType, setHousingType] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!decisionTitle.trim() || !branchName.trim()) return;

    const overrides: BranchOverrides = {
      status: {
        lifeState,
        headline: headline.trim() || `${branchName.trim()} life path`,
        isObservedReality: false,
        quantumAmplitude: quantumWeight,
      },
    };

    if (overrideAppearance) {
      overrides.appearance = {
        accentTone,
        ...(hair.trim() ? { hair: hair.trim() } : {}),
        ...(eyewear.trim() ? { eyewear: eyewear.trim() } : {}),
        ...(attire.trim() ? { attire: attire.trim() } : {}),
        ...(hair.trim() || attire.trim()
          ? {
              portraitUrl: undefined,
              visualMarkers: [
                hair.trim() || baseAttr.appearance.hair,
                attire.trim() || baseAttr.appearance.attire,
              ],
            }
          : {}),
      };
    }

    if (overrideCareer) {
      overrides.career = {
        ...(role.trim() ? { role: role.trim() } : {}),
        ...(organization.trim() ? { organization: organization.trim() } : {}),
        ...(industry.trim() ? { industry: industry.trim() } : {}),
        employmentType,
      };
    }

    if (overrideFamily) {
      overrides.family = {
        relationshipStatus,
        ...(householdSummary.trim()
          ? { householdSummary: householdSummary.trim() }
          : {}),
        ...(newMemberName.trim()
          ? {
              members: {
                upsert: [
                  {
                    id: `fam_${Date.now().toString(36)}`,
                    name: newMemberName.trim(),
                    relation: newMemberRelation,
                    notes: `Added in ${branchName.trim()}`,
                  },
                ],
              },
            }
          : {}),
      };
    }

    if (city.trim() || housingType.trim()) {
      overrides.environment = {
        ...(city.trim() ? { city: city.trim() } : {}),
        ...(housingType.trim() ? { housingType: housingType.trim() } : {}),
      };
    }

    onCreateFork({
      parentBranchId,
      decisionTitle: decisionTitle.trim(),
      decisionContext:
        decisionContext.trim() ||
        `Crossroads occurring on ${parentResolved.branch.name} in ${decisionYear}.`,
      decisionYear,
      optionLabel: optionLabel.trim() || branchName.trim(),
      optionSummary: headline.trim() || `Alternate reality: ${branchName.trim()}`,
      branchName: branchName.trim(),
      divergenceSummary:
        headline.trim() ||
        `Branched from ${parentResolved.branch.name} at ${decisionTitle.trim()}.`,
      quantumWeight,
      overrides,
      initialEventTitle: decisionTitle.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fork-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-800 bg-[#101520] p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs font-medium text-sky-400">
              Add a Life Crossroads
            </p>
            <h2
              id="fork-modal-title"
              className="mt-1 text-xl font-semibold text-white"
            >
              Create a New Alternate Timeline
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Leave any field blank to automatically carry it over from the
              parent timeline.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Which timeline does this split happen on?
              </label>
              <select
                value={parentBranchId}
                onChange={(e) => setParentBranchId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                {Object.values(profile.branches).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Year of Decision
              </label>
              <input
                type="number"
                min={profile.birthYear + 10}
                max={2060}
                value={decisionYear}
                onChange={(e) => setDecisionYear(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-800/80 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-sky-400">
              1. The Crossroads
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  What was the decision? *
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Moved to Zurich for a year"
                  value={decisionTitle}
                  onChange={(e) => setDecisionTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Name for this new timeline *
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Zurich Acoustic Studio"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300">
                  What choice did you take?
                </label>
                <input
                  type="text"
                  placeholder="e.g. Packed up and took the job in Switzerland"
                  value={optionLabel}
                  onChange={(e) => setOptionLabel(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Likelihood ({Math.round(quantumWeight * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.05}
                  value={quantumWeight}
                  onChange={(e) => setQuantumWeight(Number(e.target.value))}
                  className="mt-3 w-full accent-sky-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Story Behind the Choice
              </label>
              <textarea
                rows={2}
                placeholder="Briefly describe what was at stake..."
                value={decisionContext}
                onChange={(e) => setDecisionContext(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-800/80 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-sky-400">
              2. Status &amp; Location Changes
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  How are you doing?
                </label>
                <select
                  value={lifeState}
                  onChange={(e) => setLifeState(e.target.value as LifeState)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  <option value="thriving">Thriving</option>
                  <option value="building">Building something new</option>
                  <option value="transitioning">In transition</option>
                  <option value="sabbatical">Taking a break / sabbatical</option>
                  <option value="reflective">Reflective</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Short Headline
                </label>
                <input
                  type="text"
                  placeholder={`Carries over: ${baseAttr.status.headline}`}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  New City (optional)
                </label>
                <input
                  type="text"
                  placeholder={`Currently ${baseAttr.environment.city}`}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Home / Setting (optional)
                </label>
                <input
                  type="text"
                  placeholder={baseAttr.environment.housingType}
                  value={housingType}
                  onChange={(e) => setHousingType(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                3. Physical Appearance Changes
              </p>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overrideAppearance}
                  onChange={(e) => setOverrideAppearance(e.target.checked)}
                  className="rounded border-slate-600 accent-sky-400"
                />
                Look different in this timeline
              </label>
            </div>
            {overrideAppearance && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Hair Style
                  </label>
                  <input
                    type="text"
                    placeholder={baseAttr.appearance.hair}
                    value={hair}
                    onChange={(e) => setHair(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Glasses / Eyewear
                  </label>
                  <input
                    type="text"
                    placeholder={baseAttr.appearance.eyewear}
                    value={eyewear}
                    onChange={(e) => setEyewear(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Clothing Style
                  </label>
                  <input
                    type="text"
                    placeholder={baseAttr.appearance.attire}
                    value={attire}
                    onChange={(e) => setAttire(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Color Mood
                  </label>
                  <select
                    value={accentTone}
                    onChange={(e) => setAccentTone(e.target.value as AccentTone)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="sky">Sky Blue</option>
                    <option value="amber">Warm Amber</option>
                    <option value="violet">Deep Violet</option>
                    <option value="rose">Coral Rose</option>
                    <option value="emerald">Forest Emerald</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                4. Career Changes
              </p>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overrideCareer}
                  onChange={(e) => setOverrideCareer(e.target.checked)}
                  className="rounded border-slate-600 accent-sky-400"
                />
                Work changes in this timeline
              </label>
            </div>
            {overrideCareer && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Job Title
                  </label>
                  <input
                    type="text"
                    placeholder={baseAttr.career.role}
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Company / Studio
                  </label>
                  <input
                    type="text"
                    placeholder={baseAttr.career.organization}
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Field
                  </label>
                  <input
                    type="text"
                    placeholder={baseAttr.career.industry}
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Work Type
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e) =>
                      setEmploymentType(e.target.value as EmploymentType)
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="employed">Employed</option>
                    <option value="founder">Founder</option>
                    <option value="academic">Academic</option>
                    <option value="fellow">Fellow</option>
                    <option value="independent">Independent</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-400">
                5. Family Changes ({baseAttr.family.members.length} carried over)
              </p>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overrideFamily}
                  onChange={(e) => setOverrideFamily(e.target.checked)}
                  className="rounded border-slate-600 accent-sky-400"
                />
                Family changes here
              </label>
            </div>
            {overrideFamily && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Relationship Status
                  </label>
                  <select
                    value={relationshipStatus}
                    onChange={(e) =>
                      setRelationshipStatus(e.target.value as RelationshipStatus)
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="single">Single</option>
                    <option value="partnered">Partnered</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Household Summary
                  </label>
                  <input
                    type="text"
                    placeholder={baseAttr.family.householdSummary}
                    value={householdSummary}
                    onChange={(e) => setHouseholdSummary(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Add New Family Member (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Name"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Relation
                  </label>
                  <select
                    value={newMemberRelation}
                    onChange={(e) =>
                      setNewMemberRelation(
                        e.target.value as 'partner' | 'spouse' | 'child' | 'pet'
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#090C12] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="partner">Partner</option>
                    <option value="spouse">Spouse</option>
                    <option value="child">Child</option>
                    <option value="pet">Pet</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
            >
              <GitBranch className="h-4 w-4" />
              Create Timeline
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
