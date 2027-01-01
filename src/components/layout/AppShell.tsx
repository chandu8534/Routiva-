import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Droplets,
  Footprints,
  Home,
  LayoutDashboard,
  PieChart,
  Plus,
  Ruler,
  Scale,
  Settings,
  Sparkles,
  Trophy,
  User,
  UtensilsCrossed,
  WifiOff,
} from 'lucide-react';
import { type NavSection } from '../../types/health';
import { type TranslationDict } from '../../i18n/translations';
import { cn, formatFullDate, addDaysISO, getTodayISO } from '../../lib/utils';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import { Button, Modal } from '../ui/Primitives';

interface AppShellProps {
  productName: string;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  onOpenQuickAdd: () => void;
  t: TranslationDict;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: Array<{
  id: NavSection;
  icon: React.FC<{ className?: string }>;
  gradient: string;
}> = [
  { id: 'dashboard', icon: LayoutDashboard, gradient: 'from-emerald-500 to-teal-500' },
  { id: 'body_3d', icon: Sparkles, gradient: 'from-emerald-500 via-cyan-500 to-violet-500' },
  { id: 'food_diary', icon: UtensilsCrossed, gradient: 'from-orange-500 to-amber-500' },
  { id: 'nutrition', icon: PieChart, gradient: 'from-violet-500 to-purple-500' },
  { id: 'water', icon: Droplets, gradient: 'from-sky-500 to-cyan-500' },
  { id: 'activity', icon: Activity, gradient: 'from-rose-500 to-orange-500' },
  { id: 'steps', icon: Footprints, gradient: 'from-indigo-500 to-blue-500' },
  { id: 'weight', icon: Scale, gradient: 'from-teal-500 to-cyan-600' },
  { id: 'measurements', icon: Ruler, gradient: 'from-pink-500 to-rose-500' },
  { id: 'analytics', icon: BarChart3, gradient: 'from-blue-500 to-indigo-600' },
  { id: 'coach', icon: Compass, gradient: 'from-emerald-500 to-cyan-500' },
  { id: 'achievements', icon: Trophy, gradient: 'from-amber-500 to-yellow-500' },
  { id: 'calendar', icon: CalendarIcon, gradient: 'from-fuchsia-500 to-purple-600' },
  { id: 'settings', icon: Settings, gradient: 'from-slate-500 to-sky-600' },
];

export const AppShell: React.FC<AppShellProps> = ({
  productName,
  activeSection,
  onSelectSection,
  selectedDate,
  onChangeDate,
  onOpenQuickAdd,
  t,
  children,
}) => {
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const mobileTabs: Array<{
    id: NavSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    matches: NavSection[];
    activeClass: string;
  }> = [
    { id: 'dashboard', label: t.mobileNav.home, icon: Home, matches: ['dashboard', 'calendar'], activeClass: 'text-emerald-600 dark:text-emerald-400' },
    { id: 'food_diary', label: t.mobileNav.food, icon: UtensilsCrossed, matches: ['food_diary', 'nutrition'], activeClass: 'text-orange-600 dark:text-orange-400' },
    { id: 'activity', label: t.mobileNav.activity, icon: Activity, matches: ['activity', 'steps', 'water'], activeClass: 'text-sky-600 dark:text-sky-400' },
    { id: 'weight', label: t.mobileNav.progress, icon: BarChart3, matches: ['body_3d', 'weight', 'measurements', 'analytics', 'achievements', 'coach'], activeClass: 'text-violet-600 dark:text-violet-400' },
    { id: 'settings', label: t.mobileNav.profile, icon: User, matches: ['settings'], activeClass: 'text-rose-600 dark:text-rose-400' },
  ];

  const sectionShowsDate = ['dashboard', 'food_diary', 'nutrition', 'water', 'activity', 'steps'].includes(activeSection);
  const today = getTodayISO();

  return (
    <div className="relative min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Animated full-color aurora mesh backdrop */}
      <div className="aurora-bg" aria-hidden="true">
        <div className="aurora-orb-1" />
        <div className="aurora-orb-2" />
        <div className="aurora-orb-3" />
      </div>

      {/* Desktop Sidebar (256px) */}
      <aside className="relative z-20 hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-surface)] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[var(--border-color)] shrink-0">
          <div className="w-9 h-9 rounded-xl gradient-bar-animated flex items-center justify-center shrink-0 shadow-md">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
              <path
                d="M3 12H7L9.5 6.5L13 18L15.5 10L17 12H21"
                stroke="#FFFFFF"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="font-bold text-sm tracking-tight gradient-text-animated truncate">
            {productName}
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
          {SIDEBAR_ITEMS.map(({ id, icon: Icon, gradient }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                onClick={() => onSelectSection(id)}
                className={cn(
                  'w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer text-left',
                  active
                    ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--border-strong)] translate-x-0.5'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]'
                )}
                aria-current={active ? 'page' : undefined}
              >
                <span
                  className={cn(
                    'w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 bg-gradient-to-br text-white transition-transform duration-200',
                    gradient,
                    active ? 'scale-105 shadow-md' : 'opacity-85'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className="truncate">{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-color)] space-y-2 shrink-0">
          {!isInstalled && (isInstallable || isIOS) && (
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
            >
              <Download className="w-3.5 h-3.5" />
              {t.common.installApp}
            </Button>
          )}
          <p className="text-[11px] text-[var(--text-muted)] px-1 leading-snug">
            Local-first storage · No account required
          </p>
        </div>
      </aside>

      {/* Main content area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Bar with animated multi-color bottom accent line */}
        <div className="sticky top-0 z-30 shrink-0">
          <header className="h-14 lg:h-16 px-4 lg:px-8 bg-[var(--bg-surface)] flex items-center justify-between gap-4 border-b border-[var(--border-color)]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="lg:hidden w-8 h-8 rounded-lg gradient-bar-animated flex items-center justify-center shrink-0 shadow-sm">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                  <path
                    d="M3 12H7L9.5 6.5L13 18L15.5 10L17 12H21"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h1 className="text-base lg:text-lg font-bold text-[var(--text-primary)] truncate">
                {t.nav[activeSection]}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {sectionShowsDate && (
                <div className="hidden sm:flex items-center gap-1 border border-[var(--border-color)] rounded-xl bg-[var(--bg-surface-solid)] p-0.5">
                  <button
                    onClick={() => onChangeDate(addDaysISO(selectedDate, -1))}
                    aria-label={t.common.previous}
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onChangeDate(today)}
                    className="px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] rounded-lg whitespace-nowrap cursor-pointer tabular-nums"
                  >
                    {selectedDate === today ? t.common.today : formatFullDate(selectedDate).split(',')[0] + ' ' + selectedDate.slice(5)}
                  </button>
                  <button
                    onClick={() => onChangeDate(addDaysISO(selectedDate, 1))}
                    aria-label={t.common.next}
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              <Button size="sm" onClick={onOpenQuickAdd}>
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">{t.common.quickAdd}</span>
              </Button>
            </div>
          </header>
          <div className="header-accent-line w-full" aria-hidden="true" />
        </div>

        {/* Mobile inline date bar */}
        {sectionShowsDate && (
          <div className="sm:hidden flex items-center justify-between px-4 py-2 border-b border-[var(--border-color)] bg-[var(--bg-surface)]">
            <button
              onClick={() => onChangeDate(addDaysISO(selectedDate, -1))}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label={t.common.previous}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => onChangeDate(today)}
              className="text-xs font-medium text-[var(--text-primary)] px-3 py-1.5 rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer tabular-nums"
            >
              {selectedDate === today ? `${t.common.today} · ${formatFullDate(selectedDate)}` : formatFullDate(selectedDate)}
            </button>
            <button
              onClick={() => onChangeDate(addDaysISO(selectedDate, 1))}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label={t.common.next}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Offline indicator banner */}
        {!isOnline && (
          <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{t.common.offlineNotice}</span>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 overflow-x-clip px-4 py-5 lg:px-8 lg:py-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 items) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 pb-safe bg-[var(--bg-surface-solid)] border-t border-[var(--border-color)] grid grid-cols-5 items-center shadow-lg"
        aria-label="Mobile navigation"
      >
        {mobileTabs.map(({ id, label, icon: Icon, matches, activeClass }) => {
          const active = matches.includes(activeSection);
          return (
            <button
              key={id}
              onClick={() => onSelectSection(id)}
              className={cn(
                'flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 cursor-pointer transition-colors',
                active ? activeClass : 'text-[var(--text-muted)]'
              )}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium truncate max-w-[68px]">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* iOS Safari install guide */}
      <Modal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} title="Install on iPhone or iPad" maxWidth="max-w-sm">
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          1. Tap the <strong>Share</strong> icon in your Safari toolbar.<br />
          2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
          3. Launch <strong>{productName}</strong> directly from your home screen with offline support.
        </p>
        <Button className="w-full mt-5 justify-center" onClick={() => setShowIOSGuide(false)}>
          {t.common.close}
        </Button>
      </Modal>
    </div>
  );
};
