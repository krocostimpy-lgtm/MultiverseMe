import { useState } from 'react';
import type { AccentTone, PhysicalAppearance } from '../architecture/types';

interface PortraitFrameProps {
  subjectName: string;
  branchName: string;
  city: string;
  appearance: PhysicalAppearance;
  aspectClass?: string;
}

const TONE_STYLES: Record<
  AccentTone,
  { glow: string; stroke: string; text: string }
> = {
  emerald: {
    glow: 'from-emerald-950/60 via-slate-900 to-[#090C12]',
    stroke: '#10B981',
    text: 'text-emerald-300',
  },
  sky: {
    glow: 'from-sky-950/60 via-slate-900 to-[#090C12]',
    stroke: '#38BDF8',
    text: 'text-sky-300',
  },
  amber: {
    glow: 'from-amber-950/50 via-slate-900 to-[#090C12]',
    stroke: '#F59E0B',
    text: 'text-amber-300',
  },
  violet: {
    glow: 'from-violet-950/60 via-slate-900 to-[#090C12]',
    stroke: '#A78BFA',
    text: 'text-violet-300',
  },
  rose: {
    glow: 'from-rose-950/50 via-slate-900 to-[#090C12]',
    stroke: '#FB7185',
    text: 'text-rose-300',
  },
};

export function PortraitFrame({
  subjectName,
  branchName,
  city,
  appearance,
  aspectClass = 'aspect-[3/4]',
}: PortraitFrameProps) {
  const [imgError, setImgError] = useState(false);
  const tone = TONE_STYLES[appearance.accentTone] ?? TONE_STYLES.sky;
  const showPhoto = Boolean(appearance.portraitUrl) && !imgError;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-slate-800 bg-[#0D121B] ${aspectClass}`}
    >
      {showPhoto ? (
        <>
          <img
            src={appearance.portraitUrl}
            alt={`${subjectName} in ${branchName}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090C12]/90 via-[#090C12]/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="text-xs font-mono tabular-nums text-slate-300">
              Age {appearance.age} · {city}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-white truncate">
              {branchName}
            </p>
          </div>
        </>
      ) : (
        <div
          className={`flex h-full w-full flex-col justify-between bg-gradient-to-br ${tone.glow} p-5`}
        >
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span className="tabular-nums">AGE {appearance.age}</span>
            <span className={tone.text}>{city}</span>
          </div>

          <div className="my-auto flex flex-col items-center justify-center py-4">
            <svg
              viewBox="0 0 120 120"
              className="h-28 w-28"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={tone.stroke}
                strokeOpacity="0.3"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <circle
                cx="60"
                cy="46"
                r="17"
                fill="none"
                stroke={tone.stroke}
                strokeWidth="1.75"
              />
              <path
                d="M28 98 C28 76, 92 76, 92 98"
                fill="none"
                stroke={tone.stroke}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {appearance.eyewear.toLowerCase() !== 'none' && (
                <g stroke={tone.stroke} strokeWidth="1.25" fill="none">
                  <circle cx="53" cy="45" r="4.5" />
                  <circle cx="67" cy="45" r="4.5" />
                  <line x1="57.5" y1="45" x2="62.5" y2="45" />
                </g>
              )}
            </svg>
            <p className="mt-2 text-center text-xs text-slate-300 line-clamp-2 max-w-[18ch]">
              {appearance.attire}
            </p>
          </div>

          <div className="border-t border-slate-800/80 pt-3">
            <p className="text-xs text-slate-400 truncate">{appearance.hair}</p>
            <p className="mt-0.5 text-sm font-semibold text-white truncate">
              {branchName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
