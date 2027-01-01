import React, { useMemo } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import {
  type ExerciseLog,
  type FoodDiaryEntry,
  type NutritionGoals,
  type StepLog,
  type UserPreferences,
  type UserProfile,
  type WaterLog,
  type WeightLog,
} from '../types/health';
import { BADGE_DEFINITIONS, FESTIVAL_CALENDAR } from '../data/contentEngine';
import { predictTransformation } from '../lib/calculations';
import { round0 } from '../lib/utils';
import { Card, ProgressBar } from './ui/Primitives';
import { SectionHero3D } from './ui/SectionHero3D';

interface AchievementsViewProps {
  profile: UserProfile;
  goals: NutritionGoals;
  preferences: UserPreferences;
  foodLogs: FoodDiaryEntry[];
  waterLogs: WaterLog[];
  stepLogs: StepLog[];
  exerciseLogs: ExerciseLog[];
  weightLogs: WeightLog[];
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  profile,
  goals,
  preferences,
  foodLogs,
  waterLogs,
  stepLogs,
  exerciseLogs,
  weightLogs,
}) => {
  const unlockedIds = useMemo(() => {
    const set = new Set<string>();
    const allDates = new Set<string>();
    foodLogs.forEach((f) => allDates.add(f.date));
    waterLogs.forEach((w) => allDates.add(w.date));
    stepLogs.forEach((s) => allDates.add(s.date));
    exerciseLogs.forEach((e) => allDates.add(e.date));
    weightLogs.forEach((w) => allDates.add(w.date));

    if (allDates.size >= 1) set.add('first_log');
    if (allDates.size >= 7) set.add('week_streak');
    if (allDates.size >= 30) set.add('month_consistent');

    const waterByDay = new Map<string, number>();
    waterLogs.forEach((w) => waterByDay.set(w.date, (waterByDay.get(w.date) ?? 0) + w.amountMl));
    if (Array.from(waterByDay.values()).some((v) => v >= goals.waterMl)) set.add('hydration_goal');

    const stepsByDay = new Map<string, number>();
    stepLogs.forEach((s) => stepsByDay.set(s.date, (stepsByDay.get(s.date) ?? 0) + s.steps));
    if (Array.from(stepsByDay.values()).some((v) => v >= goals.stepGoal)) set.add('step_milestone');

    if (exerciseLogs.length >= 5) set.add('exercise_consistency');

    const pred = predictTransformation(weightLogs, profile.startingWeightKg, profile.targetWeightKg, profile.currentWeightKg);
    if (Math.abs(pred.totalChangeKg) >= 1 && pred.directionAligned) set.add('weight_1kg');
    if (pred.progressPercent >= 25 && weightLogs.length >= 2) set.add('progress_25');
    if (pred.progressPercent >= 50 && weightLogs.length >= 2) set.add('progress_50');
    if (pred.progressPercent >= 75 && weightLogs.length >= 2) set.add('progress_75');
    if (pred.progressPercent >= 100 && weightLogs.length >= 2) set.add('progress_100');

    return set;
  }, [foodLogs, waterLogs, stepLogs, exerciseLogs, weightLogs, goals, profile]);

  const lang = preferences.language;
  const pct = round0((unlockedIds.size / BADGE_DEFINITIONS.length) * 100);

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="achievements"
        eyebrow="Milestones & Badges"
        title="Achievements Showcase"
        subtitle="Historical milestones are preserved even if you take a break from tracking."
        icon={<Award className="w-5 h-5" />}
        score={pct}
        stats={[
          { label: 'Unlocked', value: `${unlockedIds.size} / ${BADGE_DEFINITIONS.length}` },
          { label: 'Completion', value: `${pct}%` },
        ]}
      />

      <Card tilt className="bg-gradient-to-r from-amber-500/12 via-[var(--bg-surface)] to-rose-500/10 border-amber-400/30">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-bold text-[var(--text-primary)]">Overall milestone progress</span>
          <span className="font-mono-num font-bold text-amber-600 dark:text-amber-400">{pct}%</span>
        </div>
        <ProgressBar value={unlockedIds.size} max={BADGE_DEFINITIONS.length} gradient="linear-gradient(90deg, #f59e0b, #f97316, #ec4899)" height={9} />
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {BADGE_DEFINITIONS.map((b) => {
          const unlocked = unlockedIds.has(b.id);
          return (
            <Card
              key={b.id}
              tilt
              className={
                unlocked
                  ? 'bg-gradient-to-br from-amber-500/14 via-[var(--bg-surface)] to-rose-500/10 border-amber-400/40'
                  : 'opacity-75'
              }
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`text-[11px] font-semibold capitalize ${unlocked ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--text-muted)]'}`}>
                  {b.category}
                </div>
                {unlocked ? (
                  <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                )}
              </div>
              <h3 className="text-sm font-bold mt-1">{b.title[lang]}</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{b.description[lang]}</p>
            </Card>
          );
        })}
      </div>

      <Card tilt className="border-amber-400/20">
        <h3 className="text-sm font-bold mb-1">Festival & celebration calendar</h3>
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Friendly, non-judgmental reminders for special occasions (localized in English, Telugu, and Hindi).
        </p>
        <div className="divide-y divide-[var(--border-color)]">
          {FESTIVAL_CALENDAR.map((f) => (
            <div key={f.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
              <div>
                <span className="font-semibold">{f.name[lang]}</span>
                <span className="text-xs text-[var(--text-muted)] ml-2 font-mono-num">
                  {String(f.month).padStart(2, '0')}-{String(f.day).padStart(2, '0')}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] sm:text-right max-w-md">{f.message[lang]}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
