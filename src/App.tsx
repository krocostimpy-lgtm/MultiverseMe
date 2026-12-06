import { useEffect, useState } from 'react';
import { GitBranch } from 'lucide-react';
import type {
  BranchId,
  BranchOverrides,
  LifeEventCategory,
  MultiverseProfile,
} from './architecture/types';
import {
  createBranchFork,
  type CreateBranchForkInput,
} from './architecture/resolver';
import { createBlankProfile, DEFAULT_PROFILE } from './data/defaultProfile';
import { GameView } from './components/GameView';
import { TimelineTreeView } from './components/TimelineTreeView';
import { MultiverseTreeView } from './components/MultiverseTreeView';
import { CompareView } from './components/CompareView';
import { ArchitectureView } from './components/ArchitectureView';
import { ForkDecisionModal } from './components/ForkDecisionModal';
import { soundEngine } from './utils/sound';

type ActiveTab = 'game' | 'wholeTree' | 'tree' | 'compare' | 'architecture';

const STORAGE_KEY = 'multiverse_me_profile_v1';

function loadInitialProfile(): MultiverseProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as MultiverseProfile;
    if (parsed && parsed.rootBranchId && parsed.branches?.[parsed.rootBranchId]) {
      return parsed;
    }
    return DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export default function App() {
  const [profile, setProfile] = useState<MultiverseProfile>(loadInitialProfile);
  const [activeTab, setActiveTab] = useState<ActiveTab>('game');
  const [selectedBranchId, setSelectedBranchId] = useState<BranchId>(() => {
    const initial = loadInitialProfile();
    return initial.branches['b_chicago_partner']
      ? 'b_chicago_partner'
      : initial.rootBranchId;
  });
  const [forkParentBranchId, setForkParentBranchId] = useState<BranchId | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [profile]);

  const handleCreateFork = (input: CreateBranchForkInput) => {
    soundEngine.playQuantumSplit();
    const { nextProfile, createdBranchId } = createBranchFork(profile, input);
    setProfile(nextProfile);
    setSelectedBranchId(createdBranchId);
    setForkParentBranchId(null);
  };

  const handleUpdateBranchOverrides = (
    branchId: BranchId,
    updater: (prev: BranchOverrides) => BranchOverrides
  ) => {
    setProfile((prev) => {
      const target = prev.branches[branchId];
      if (!target) return prev;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        branches: {
          ...prev.branches,
          [branchId]: {
            ...target,
            overrides: updater(target.overrides),
          },
        },
      };
    });
  };

  const handleAddLifeEvent = (
    branchId: BranchId,
    year: number,
    category: LifeEventCategory,
    title: string,
    description: string
  ) => {
    soundEngine.playSelect();
    setProfile((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      lifeEvents: [
        ...prev.lifeEvents,
        {
          id: `ev_${Date.now().toString(36)}`,
          branchId,
          year,
          age: Math.max(1, year - prev.birthYear),
          category,
          title,
          description,
        },
      ],
    }));
  };

  const handleResetDemo = () => {
    soundEngine.playJumpReality();
    setProfile(DEFAULT_PROFILE);
    setSelectedBranchId('b_chicago_partner');
  };

  const handleCreateBlankProfile = (name: string) => {
    soundEngine.playQuantumSplit();
    const blank = createBlankProfile(name);
    setProfile(blank);
    setSelectedBranchId(blank.rootBranchId);
    setActiveTab('wholeTree');
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'game', label: 'Play Story' },
    { id: 'wholeTree', label: 'Tree View' },
    { id: 'tree', label: 'Life Details' },
    { id: 'compare', label: 'Compare Selves' },
    { id: 'architecture', label: 'Data Model' },
  ];

  return (
    <div className="min-h-screen bg-[#090C12] text-slate-100 observatory-grid">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#090C12]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('game')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
          >
            Multiverse Me
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 overflow-x-auto text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setActiveTab(item.id);
                  }}
                  className={`pb-0.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-sky-400 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setForkParentBranchId(selectedBranchId)}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              <GitBranch className="h-3.5 w-3.5" />
              New Crossroads
            </button>
          </div>
        </div>
      </header>

      <main>
        {activeTab === 'game' && (
          <GameView
            profile={profile}
            selectedBranchId={selectedBranchId}
            onSelectBranch={setSelectedBranchId}
            onOpenForkModal={(branchId) => setForkParentBranchId(branchId)}
            onSwitchTab={(tab) => setActiveTab(tab)}
            onCreateBlankProfile={handleCreateBlankProfile}
          />
        )}

        {activeTab === 'wholeTree' && (
          <MultiverseTreeView
            profile={profile}
            selectedBranchId={selectedBranchId}
            onSelectBranch={setSelectedBranchId}
            onOpenForkModal={(branchId) => setForkParentBranchId(branchId)}
            onJumpToGame={(branchId) => {
              setSelectedBranchId(branchId);
              setActiveTab('game');
            }}
            onEditInLifeMap={(branchId) => {
              setSelectedBranchId(branchId);
              setActiveTab('tree');
            }}
          />
        )}

        {activeTab === 'tree' && (
          <TimelineTreeView
            profile={profile}
            selectedBranchId={selectedBranchId}
            onSelectBranch={setSelectedBranchId}
            onOpenForkModal={(branchId) => setForkParentBranchId(branchId)}
            onUpdateBranchOverrides={handleUpdateBranchOverrides}
            onAddLifeEvent={handleAddLifeEvent}
          />
        )}

        {activeTab === 'compare' && (
          <CompareView
            profile={profile}
            initialBranchAId={selectedBranchId}
          />
        )}

        {activeTab === 'architecture' && (
          <ArchitectureView
            profile={profile}
            selectedBranchId={selectedBranchId}
            onSelectBranch={setSelectedBranchId}
            onResetDemo={handleResetDemo}
            onCreateBlankProfile={handleCreateBlankProfile}
          />
        )}
      </main>

      {forkParentBranchId && (
        <ForkDecisionModal
          profile={profile}
          initialParentBranchId={forkParentBranchId}
          onClose={() => setForkParentBranchId(null)}
          onCreateFork={handleCreateFork}
        />
      )}
    </div>
  );
}
