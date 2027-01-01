import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  type ExerciseLog,
  type FoodDiaryEntry,
  type NavSection,
  type StepLog,
  type WaterLog,
  type WeightLog,
} from '../types/health';
import { formatDateISO, getTodayISO, round0 } from '../lib/utils';
import { Button, Card } from './ui/Primitives';
import { SectionHero3D } from './ui/SectionHero3D';

interface CalendarViewProps {
  foodLogs: FoodDiaryEntry[];
  waterLogs: WaterLog[];
  stepLogs: StepLog[];
  exerciseLogs: ExerciseLog[];
  weightLogs: WeightLog[];
  onSelectDate: (date: string, target: NavSection) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  foodLogs,
  waterLogs,
  stepLogs,
  exerciseLogs,
  weightLogs,
  onSelectDate,
}) => {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const summaryByDate = useMemo(() => {
    const map = new Map<string, { cal: number; water: number; steps: number; ex: number; weight?: number }>();
    const ensure = (d: string) => {
      if (!map.has(d)) map.set(d, { cal: 0, water: 0, steps: 0, ex: 0 });
      return map.get(d)!;
    };
    foodLogs.forEach((f) => { ensure(f.date).cal += f.calories; });
    waterLogs.forEach((w) => { ensure(w.date).water += w.amountMl; });
    stepLogs.forEach((s) => { ensure(s.date).steps += s.steps; });
    exerciseLogs.forEach((e) => { ensure(e.date).ex += e.durationMinutes; });
    weightLogs.forEach((w) => { ensure(w.date).weight = w.weightKg; });
    return map;
  }, [foodLogs, waterLogs, stepLogs, exerciseLogs, weightLogs]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const today = getTodayISO();

  const activeMonthCount = Array.from(summaryByDate.keys()).filter((d) =>
    d.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`)
  ).length;

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="calendar"
        eyebrow="Activity Timeline"
        title="Health Calendar"
        subtitle="Select any day to jump directly into your logged meals, hydration, steps, workouts, and weigh-ins."
        icon={<CalendarIcon className="w-5 h-5" />}
        score={Math.min(100, Math.round((activeMonthCount / Math.max(1, daysInMonth)) * 100))}
        stats={[
          { label: 'Active Days', value: `${activeMonthCount} / ${daysInMonth}` },
          { label: 'Total Logged', value: `${summaryByDate.size} days` },
        ]}
      />

      <Card tilt className="space-y-4 border-cyan-400/25">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold gradient-text-animated">
            {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="outline" onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
              Today
            </Button>
            <Button size="icon" variant="outline" onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[var(--text-muted)]">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} className="h-16 sm:h-20" />;
            const iso = formatDateISO(new Date(year, month, day));
            const info = summaryByDate.get(iso);
            const isToday = iso === today;
            const hasData = !!info && (info.cal > 0 || info.water > 0 || info.steps > 0 || info.ex > 0 || info.weight !== undefined);
            return (
              <button
                key={iso}
                type="button"
                onClick={() => onSelectDate(iso, 'dashboard')}
                className={`h-16 sm:h-20 rounded-xl border p-1.5 text-left flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${
                  isToday
                    ? 'border-cyan-400 bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 shadow-sm'
                    : hasData
                      ? 'border-emerald-400/40 bg-gradient-to-br from-emerald-500/8 to-indigo-500/8 hover:border-cyan-400'
                      : 'border-[var(--border-color)] hover:bg-[var(--bg-subtle)]/70'
                }`}
              >
                <span className={`font-mono-num text-xs font-bold ${isToday ? 'text-cyan-600 dark:text-cyan-300' : 'text-[var(--text-primary)]'}`}>
                  {day}
                </span>
                {hasData && (
                  <div className="text-[10px] font-mono-num leading-tight text-[var(--text-muted)] space-y-0.5 truncate">
                    {info!.cal > 0 && <div className="text-emerald-600 dark:text-emerald-400 font-semibold">{round0(info!.cal)} kcal</div>}
                    {info!.weight !== undefined && <div className="hidden sm:block text-indigo-600 dark:text-indigo-400">{info!.weight} kg</div>}
                    {info!.water > 0 && info!.cal === 0 && <div className="text-sky-600 dark:text-sky-400">{info!.water} ml</div>}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
