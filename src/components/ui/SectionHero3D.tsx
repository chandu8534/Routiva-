import React from 'react';
import { HealthCore3D, type HealthCoreTheme } from './HealthCore3D';

interface SectionStat {
  label: string;
  value: string;
}

interface SectionHero3DProps {
  theme: HealthCoreTheme;
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  score?: number;
  stats?: SectionStat[];
  actions?: React.ReactNode;
}

const HERO_STYLES: Record<HealthCoreTheme, { bg: string; eyebrow: string; title: string; iconBg: string; border: string }> = {
  wellness: {
    bg: 'from-slate-950 via-indigo-950 to-emerald-950',
    eyebrow: 'text-emerald-300',
    title: 'from-emerald-300 via-cyan-200 to-violet-300',
    iconBg: 'from-emerald-400 to-cyan-500',
    border: 'border-emerald-400/25',
  },
  food: {
    bg: 'from-slate-950 via-emerald-950 to-amber-950',
    eyebrow: 'text-amber-300',
    title: 'from-emerald-300 via-amber-200 to-rose-300',
    iconBg: 'from-emerald-500 to-amber-500',
    border: 'border-emerald-400/25',
  },
  nutrition: {
    bg: 'from-slate-950 via-teal-950 to-fuchsia-950',
    eyebrow: 'text-teal-300',
    title: 'from-teal-300 via-sky-200 to-pink-300',
    iconBg: 'from-teal-400 to-blue-500',
    border: 'border-teal-400/25',
  },
  water: {
    bg: 'from-slate-950 via-sky-950 to-indigo-950',
    eyebrow: 'text-cyan-300',
    title: 'from-sky-300 via-cyan-200 to-indigo-300',
    iconBg: 'from-sky-400 to-cyan-500',
    border: 'border-sky-400/25',
  },
  activity: {
    bg: 'from-slate-950 via-orange-950 to-rose-950',
    eyebrow: 'text-orange-300',
    title: 'from-amber-200 via-orange-300 to-rose-300',
    iconBg: 'from-orange-500 to-rose-500',
    border: 'border-orange-400/25',
  },
  steps: {
    bg: 'from-slate-950 via-indigo-950 to-purple-950',
    eyebrow: 'text-indigo-300',
    title: 'from-indigo-200 via-violet-300 to-cyan-300',
    iconBg: 'from-indigo-500 to-violet-500',
    border: 'border-indigo-400/25',
  },
  weight: {
    bg: 'from-slate-950 via-emerald-950 to-sky-950',
    eyebrow: 'text-emerald-300',
    title: 'from-emerald-200 via-teal-200 to-sky-300',
    iconBg: 'from-emerald-500 to-teal-500',
    border: 'border-emerald-400/25',
  },
  measurements: {
    bg: 'from-slate-950 via-fuchsia-950 to-cyan-950',
    eyebrow: 'text-fuchsia-300',
    title: 'from-fuchsia-200 via-violet-200 to-cyan-300',
    iconBg: 'from-fuchsia-500 to-violet-500',
    border: 'border-fuchsia-400/25',
  },
  analytics: {
    bg: 'from-slate-950 via-blue-950 to-purple-950',
    eyebrow: 'text-blue-300',
    title: 'from-sky-200 via-violet-200 to-pink-300',
    iconBg: 'from-blue-500 to-purple-500',
    border: 'border-blue-400/25',
  },
  coach: {
    bg: 'from-slate-950 via-violet-950 to-pink-950',
    eyebrow: 'text-pink-300',
    title: 'from-violet-200 via-pink-200 to-cyan-200',
    iconBg: 'from-violet-500 to-pink-500',
    border: 'border-violet-400/25',
  },
  achievements: {
    bg: 'from-slate-950 via-amber-950 to-rose-950',
    eyebrow: 'text-amber-300',
    title: 'from-yellow-200 via-amber-300 to-rose-300',
    iconBg: 'from-amber-400 to-orange-500',
    border: 'border-amber-400/25',
  },
  calendar: {
    bg: 'from-slate-950 via-cyan-950 to-indigo-950',
    eyebrow: 'text-cyan-300',
    title: 'from-cyan-200 via-emerald-200 to-indigo-300',
    iconBg: 'from-cyan-500 to-emerald-500',
    border: 'border-cyan-400/25',
  },
  settings: {
    bg: 'from-slate-950 via-slate-900 to-cyan-950',
    eyebrow: 'text-sky-300',
    title: 'from-sky-200 via-emerald-200 to-indigo-200',
    iconBg: 'from-sky-500 to-emerald-500',
    border: 'border-sky-400/20',
  },
};

export const SectionHero3D: React.FC<SectionHero3DProps> = ({
  theme,
  eyebrow,
  title,
  subtitle,
  icon,
  score = 72,
  stats,
  actions,
}) => {
  const s = HERO_STYLES[theme];

  return (
    <div
      className={`hero-3d-shell rounded-2xl bg-gradient-to-br ${s.bg} border ${s.border} p-4 sm:p-5 lg:p-6 text-white shadow-xl grid grid-cols-1 md:grid-cols-12 gap-4 items-center min-w-0 overflow-hidden`}
    >
      <div className="md:col-span-8 space-y-3 relative z-10 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.iconBg} text-white flex items-center justify-center shadow-lg shrink-0 float-gentle`}>
            {icon}
          </div>
          <div className="min-w-0">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${s.eyebrow}`}>{eyebrow}</div>
            <h2 className={`text-lg sm:text-xl lg:text-2xl font-bold tracking-tight bg-gradient-to-r ${s.title} bg-clip-text text-transparent truncate`}>
              {title}
            </h2>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-white/75 max-w-xl leading-relaxed">{subtitle}</p>

        {stats && stats.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {stats.map((st) => (
              <div
                key={st.label}
                className="px-3 py-2 rounded-xl bg-white/8 border border-white/12 min-w-[88px] flex-1 sm:flex-none"
              >
                <div className="text-[10px] text-white/60 uppercase tracking-wide">{st.label}</div>
                <div className="font-mono-num text-sm font-bold text-white mt-0.5">{st.value}</div>
              </div>
            ))}
          </div>
        )}

        {actions && <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div>}
      </div>

      <div className="md:col-span-4 h-44 sm:h-48 md:h-44 w-full min-w-0 max-w-full overflow-hidden relative z-10">
        <HealthCore3D theme={theme} score={score} />
      </div>
    </div>
  );
};
