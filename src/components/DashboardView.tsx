import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  Droplets,
  Flame,
  Footprints,
  Plus,
  Scale,
  UtensilsCrossed,
} from 'lucide-react';
import {
  type BodyMeasurementLog,
  type ExerciseLog,
  type FoodDiaryEntry,
  type NavSection,
  type NutritionGoals,
  type StepLog,
  type UserPreferences,
  type UserProfile,
  type WaterLog,
  type WeightLog,
} from '../types/health';
import { type TranslationDict } from '../i18n/translations';
import { calculateDailyHealthScore } from '../lib/calculations';
import { buildBodyTimeline } from '../lib/bodyModel';
import {
  getActiveFestival,
  getDailyQuote,
  getWeekendMessage,
  STREAK_RECOVERY_MESSAGES,
} from '../data/contentEngine';
import {
  daysBetweenISO,
  formatShortDate,
  getLastNDaysISO,
  getTodayISO,
  round0,
  round1,
} from '../lib/utils';
import { db } from '../db/database';
import { Button, Card, ProgressBar, ProgressRing } from './ui/Primitives';
import { HealthCore3D } from './ui/HealthCore3D';

interface DashboardViewProps {
  profile: UserProfile;
  goals: NutritionGoals;
  preferences: UserPreferences;
  selectedDate: string;
  foodLogs: FoodDiaryEntry[];
  waterLogs: WaterLog[];
  stepLogs: StepLog[];
  exerciseLogs: ExerciseLog[];
  weightLogs: WeightLog[];
  measurements: BodyMeasurementLog[];
  t: TranslationDict;
  onNavigate: (section: NavSection) => void;
  onFeedback: (msg: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  goals,
  preferences,
  selectedDate,
  foodLogs,
  waterLogs,
  stepLogs,
  exerciseLogs,
  weightLogs,
  measurements,
  t,
  onNavigate,
  onFeedback,
}) => {
  const bodyPreview = useMemo(
    () => buildBodyTimeline(profile, weightLogs, measurements).current,
    [profile, weightLogs, measurements]
  );
  const today = getTodayISO();

  const summary = useMemo(() => {
    const dayFood = foodLogs.filter((f) => f.date === selectedDate);
    const dayWater = waterLogs.filter((w) => w.date === selectedDate);
    const daySteps = stepLogs.filter((s) => s.date === selectedDate);
    const dayEx = exerciseLogs.filter((e) => e.date === selectedDate);

    const calories = round0(dayFood.reduce((s, f) => s + f.calories, 0));
    const protein = round1(dayFood.reduce((s, f) => s + f.protein, 0));
    const carbs = round1(dayFood.reduce((s, f) => s + f.carbs, 0));
    const fat = round1(dayFood.reduce((s, f) => s + f.fat, 0));
    const fiber = round1(dayFood.reduce((s, f) => s + f.fiber, 0));
    const waterMl = round0(dayWater.reduce((s, w) => s + w.amountMl, 0));
    const steps = round0(daySteps.reduce((s, st) => s + st.steps, 0));
    const exMinutes = round0(dayEx.reduce((s, e) => s + e.durationMinutes, 0));
    const exCalories = round0(dayEx.reduce((s, e) => s + e.caloriesBurned, 0));
    const remaining = goals.calorieTarget - calories;

    const loggedDatesSet = new Set<string>();
    foodLogs.forEach((f) => loggedDatesSet.add(f.date));
    waterLogs.forEach((w) => loggedDatesSet.add(w.date));
    stepLogs.forEach((s) => loggedDatesSet.add(s.date));
    exerciseLogs.forEach((e) => loggedDatesSet.add(e.date));
    weightLogs.forEach((w) => loggedDatesSet.add(w.date));

    const sortedDates = Array.from(loggedDatesSet).sort();
    let streak = 0;
    let cursor = loggedDatesSet.has(today) ? today : '';
    if (cursor) {
      while (loggedDatesSet.has(cursor)) {
        streak++;
        const dt = new Date(cursor + 'T00:00:00');
        dt.setDate(dt.getDate() - 1);
        cursor = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      }
    }

    const lastLoggedDate = sortedDates.length ? sortedDates[sortedDates.length - 1] : null;
    const gapDays = lastLoggedDate ? daysBetweenISO(lastLoggedDate, today) : 0;
    const needsRecovery = lastLoggedDate !== null && gapDays >= 2;

    const score = calculateDailyHealthScore({
      caloriesConsumed: calories,
      calorieTarget: goals.calorieTarget,
      proteinConsumed: protein,
      proteinTarget: goals.proteinGrams,
      waterMl,
      waterTargetMl: goals.waterMl,
      steps,
      stepGoal: goals.stepGoal,
      exerciseMinutes: exMinutes,
      hasAnyLogToday: dayFood.length > 0 || dayWater.length > 0 || daySteps.length > 0 || dayEx.length > 0,
      streakDays: streak,
    });

    const last7 = getLastNDaysISO(7, selectedDate).map((d) => ({
      date: d,
      label: formatShortDate(d),
      calories: round0(foodLogs.filter((f) => f.date === d).reduce((s, f) => s + f.calories, 0)),
      target: goals.calorieTarget,
    }));

    return {
      dayFood,
      calories,
      protein,
      carbs,
      fat,
      fiber,
      waterMl,
      steps,
      exMinutes,
      exCalories,
      remaining,
      streak,
      needsRecovery,
      score,
      last7,
      totalLoggedDays: loggedDatesSet.size,
    };
  }, [foodLogs, waterLogs, stepLogs, exerciseLogs, weightLogs, selectedDate, goals, today]);

  const hour = new Date().getHours();
  const greetWord = hour < 12 ? t.greeting.morning : hour < 17 ? t.greeting.afternoon : t.greeting.evening;
  const festival = preferences.festivalMessagesEnabled ? getActiveFestival() : null;
  const weekendMsg = preferences.motivationalEnabled ? getWeekendMessage(preferences.language) : null;
  const quote = preferences.motivationalEnabled ? getDailyQuote(preferences.language) : null;
  const recovery = STREAK_RECOVERY_MESSAGES[preferences.language];

  const latestWeight = weightLogs.length
    ? [...weightLogs].sort((a, b) => a.date.localeCompare(b.date))[weightLogs.length - 1].weightKg
    : profile.currentWeightKg;

  const quickWater = async (ml: number) => {
    await db.waterLogs.add({ date: selectedDate, amountMl: ml, timestamp: new Date().toISOString() });
    onFeedback(`+${ml} ml water logged`);
  };

  const highlights: string[] = [];
  if (summary.dayFood.length === 0) {
    highlights.push('Log your first meal today to see protein, fiber, and calorie balance.');
  } else if (summary.protein < goals.proteinGrams * 0.65) {
    highlights.push(`Protein is at ${summary.protein}g of ${goals.proteinGrams}g — consider dal, paneer, eggs, curd, or soya chunks.`);
  }
  if (summary.waterMl < goals.waterMl * 0.5) {
    highlights.push(`Hydration is at ${summary.waterMl} ml of ${goals.waterMl} ml. A 250 ml glass helps steady energy.`);
  }
  if (summary.steps < goals.stepGoal * 0.5) {
    highlights.push(`A 15-minute walk adds roughly 1,500–1,800 steps toward your ${goals.stepGoal.toLocaleString()} step goal.`);
  }
  if (highlights.length === 0) {
    highlights.push('Balanced day so far — steady habits across meals, water, and movement.');
  }

  return (
    <div className="space-y-5">
      {/* Greeting & Quick Actions Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text-animated">
            {greetWord}{profile.name ? `, ${profile.name}` : ''}
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {t.common.streak}: <strong className="font-mono-num text-[var(--text-primary)]">{summary.streak} {t.common.days}</strong>
            <span className="mx-2" aria-hidden="true">·</span>
            {summary.totalLoggedDays} total days tracked
            {quote && (
              <>
                <span className="mx-2 hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline italic">{quote}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => onNavigate('food_diary')}>
            <UtensilsCrossed className="w-3.5 h-3.5" />
            {t.dashboard.logFood}
          </Button>
          <Button size="sm" variant="outline" onClick={() => quickWater(250)}>
            <Droplets className="w-3.5 h-3.5 text-sky-500" />
            +250 ml
          </Button>
          <Button size="sm" variant="outline" onClick={() => onNavigate('steps')}>
            <Footprints className="w-3.5 h-3.5 text-indigo-500" />
            {t.dashboard.logSteps}
          </Button>
          <Button size="sm" variant="outline" onClick={() => onNavigate('activity')}>
            <Activity className="w-3.5 h-3.5 text-orange-500" />
            {t.dashboard.logExercise}
          </Button>
        </div>
      </div>

      {/* Gentle streak recovery notice */}
      {summary.needsRecovery && (
        <Card className="border-amber-300/70 dark:border-amber-700 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/50 dark:to-orange-950/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">{recovery.title}</h3>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 max-w-2xl">{recovery.body}</p>
            </div>
            <Button size="sm" onClick={() => onNavigate('food_diary')}>Restart today</Button>
          </div>
        </Card>
      )}

      {/* Festival or Weekend Friendly Note */}
      {(festival || weekendMsg) && (
        <Card className="bg-gradient-to-r from-emerald-500/12 via-cyan-500/12 to-violet-500/12 border-emerald-500/25 py-3.5">
          <p className="text-xs font-medium text-[var(--text-primary)]">
            {festival ? (
              <>
                <strong>{festival.name[preferences.language]}:</strong> {festival.message[preferences.language]}
              </>
            ) : (
              weekendMsg
            )}
          </p>
        </Card>
      )}

      {/* Vibrant 3D Wellness Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Very-First 3D Wellness Energy Core */}
        <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-emerald-950 border border-emerald-500/30 p-4 sm:p-5 flex flex-col justify-between text-white shadow-xl overflow-hidden min-h-[300px] sm:min-h-[330px] min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                3D Wellness Core
              </div>
              <h3 className="text-base font-bold mt-0.5 truncate">{t.dashboard.healthScore}: {summary.score.total}</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('body_3d')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-white text-[11px] font-semibold transition-all cursor-pointer shrink-0"
            >
              3D Hub
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="h-52 sm:h-60 w-full min-w-0 my-2 rounded-xl overflow-hidden">
            <HealthCore3D
              theme="wellness"
              score={summary.score.total}
              proteinRatio={Math.min(1, summary.protein / Math.max(1, goals.proteinGrams))}
              carbsRatio={Math.min(1, summary.carbs / Math.max(1, goals.carbsGrams))}
              fatRatio={Math.min(1, summary.fat / Math.max(1, goals.fatGrams))}
              waterRatio={Math.min(1, summary.waterMl / Math.max(1, goals.waterMl))}
              stepsRatio={Math.min(1, summary.steps / Math.max(1, goals.stepGoal))}
              exerciseRatio={Math.min(1, summary.exMinutes / 45)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-100/75 pt-2 border-t border-white/10">
            <span className="font-mono-num">
              <strong className="text-amber-300">{bodyPreview.metrics.weightKg} kg</strong>
              <span className="mx-1.5 text-white/30">·</span>
              {bodyPreview.metrics.heightCm} cm
            </span>
            <span className="font-mono-num text-cyan-200/90">
              P {summary.score.nutrition}/30 · W {summary.score.hydration}/20 · S {summary.score.steps}/20
            </span>
          </div>
        </div>

        {/* Calorie Summary Ring & Shimmering Macro Bars */}
        <Card tilt className="lg:col-span-7 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{t.dashboard.calorieSummary}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{t.dashboard.exerciseSeparate}</p>
            </div>
            <button
              onClick={() => onNavigate('food_diary')}
              className="text-xs font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Open diary <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 lg:gap-8">
            <ProgressRing
              value={summary.calories}
              max={goals.calorieTarget}
              size={152}
              strokeWidth={13}
              gradientColors={summary.remaining >= 0 ? ['#10b981', '#0ea5e9'] : ['#f43f5e', '#f97316']}
              label={String(Math.abs(summary.remaining))}
              sublabel={summary.remaining >= 0 ? t.common.remaining : 'over target'}
            />

            <div className="flex-1 w-full space-y-5">
              <div className="grid grid-cols-3 gap-3 text-center sm:text-left">
                <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)]">
                  <div className="text-[11px] text-[var(--text-muted)]">{t.common.target}</div>
                  <div className="font-mono-num text-lg font-bold">{goals.calorieTarget}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-500/10">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">{t.common.consumed}</div>
                  <div className="font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-300">{summary.calories}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-orange-500/10">
                  <div className="text-[11px] text-orange-700 dark:text-orange-300">{t.common.burned}</div>
                  <div className="font-mono-num text-lg font-bold text-orange-600 dark:text-orange-400">~{summary.exCalories}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-emerald-700 dark:text-emerald-300">{t.common.protein}</span>
                    <span className="font-mono-num font-semibold">{summary.protein}/{goals.proteinGrams}g</span>
                  </div>
                  <ProgressBar
                    value={summary.protein}
                    max={goals.proteinGrams}
                    gradient="linear-gradient(90deg, #10b981, #14b8a6)"
                    height={8}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-blue-700 dark:text-blue-300">{t.common.carbs}</span>
                    <span className="font-mono-num font-semibold">{summary.carbs}/{goals.carbsGrams}g</span>
                  </div>
                  <ProgressBar
                    value={summary.carbs}
                    max={goals.carbsGrams}
                    gradient="linear-gradient(90deg, #3b82f6, #06b6d4)"
                    height={8}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-amber-700 dark:text-amber-300">{t.common.fat}</span>
                    <span className="font-mono-num font-semibold">{summary.fat}/{goals.fatGrams}g</span>
                  </div>
                  <ProgressBar
                    value={summary.fat}
                    max={goals.fatGrams}
                    gradient="linear-gradient(90deg, #f59e0b, #f97316)"
                    height={8}
                  />
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">{t.dashboard.healthScoreNote}</p>
        </Card>
      </div>

      {/* 4 Vibrant Color-Coded 3D Tilt Snapshot Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card
          tilt
          className="cursor-pointer bg-gradient-to-br from-sky-500/12 via-[var(--bg-surface)] to-cyan-500/15 border-sky-400/30"
          onClick={() => onNavigate('water')}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">{t.dashboard.waterIntake}</span>
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-400 text-white flex items-center justify-center shadow-md">
              <Droplets className="w-4 h-4" />
            </span>
          </div>
          <div className="font-mono-num text-2xl font-bold">{summary.waterMl} <span className="text-xs font-normal text-[var(--text-muted)]">ml</span></div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5 mb-3">Target {goals.waterMl} ml</div>
          <ProgressBar value={summary.waterMl} max={goals.waterMl} gradient="linear-gradient(90deg, #0ea5e9, #06b6d4)" height={7} />
        </Card>

        <Card
          tilt
          className="cursor-pointer bg-gradient-to-br from-indigo-500/12 via-[var(--bg-surface)] to-violet-500/15 border-indigo-400/30"
          onClick={() => onNavigate('steps')}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">{t.dashboard.stepCounter}</span>
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center shadow-md">
              <Footprints className="w-4 h-4" />
            </span>
          </div>
          <div className="font-mono-num text-2xl font-bold">{summary.steps.toLocaleString()}</div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5 mb-3">Target {goals.stepGoal.toLocaleString()}</div>
          <ProgressBar value={summary.steps} max={goals.stepGoal} gradient="linear-gradient(90deg, #6366f1, #a855f7)" height={7} />
        </Card>

        <Card
          tilt
          className="cursor-pointer bg-gradient-to-br from-orange-500/12 via-[var(--bg-surface)] to-rose-500/15 border-orange-400/30"
          onClick={() => onNavigate('activity')}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-orange-700 dark:text-orange-300">Exercise</span>
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white flex items-center justify-center shadow-md">
              <Flame className="w-4 h-4" />
            </span>
          </div>
          <div className="font-mono-num text-2xl font-bold">{summary.exMinutes} <span className="text-xs font-normal text-[var(--text-muted)]">min</span></div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5 mb-3">~{summary.exCalories} kcal separate</div>
          <ProgressBar value={summary.exMinutes} max={30} gradient="linear-gradient(90deg, #f97316, #f43f5e)" height={7} />
        </Card>

        <Card
          tilt
          className="cursor-pointer bg-gradient-to-br from-emerald-500/12 via-[var(--bg-surface)] to-teal-500/15 border-emerald-400/30"
          onClick={() => onNavigate('weight')}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{t.dashboard.weightProgress}</span>
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-md">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div className="font-mono-num text-2xl font-bold">{latestWeight} <span className="text-xs font-normal text-[var(--text-muted)]">kg</span></div>
          <div className="text-[11px] text-[var(--text-muted)] mt-0.5 mb-2">Goal {profile.targetWeightKg} kg</div>
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {round1(Math.abs(latestWeight - profile.targetWeightKg))} kg to goal
          </div>
        </Card>
      </div>

      {/* Bottom Split: Colorful Gradient 7-Day Calorie Chart + Meals & Coach */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold">{t.dashboard.weeklyCalories}</h3>
              <p className="text-xs text-[var(--text-muted)]">Consumed kcal vs daily target ({goals.calorieTarget} kcal)</p>
            </div>
            <button onClick={() => onNavigate('analytics')} className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer">
              Analytics
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.last7} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashCalBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" />
                    <stop offset="55%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface-solid)',
                    borderColor: 'var(--border-color)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="calories" name="Consumed (kcal)" fill="url(#dashCalBarGrad)" radius={[8, 8, 2, 2]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="lg:col-span-5 space-y-5">
          <Card tilt>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold">{t.dashboard.todaysMeals}</h3>
              <Button size="sm" variant="ghost" onClick={() => onNavigate('food_diary')}>
                <Plus className="w-3.5 h-3.5" /> Add
              </Button>
            </div>
            {summary.dayFood.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                No meals logged for {selectedDate}. Tap <strong>Log Food</strong> to search Indian or international foods.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-color)] max-h-48 overflow-y-auto">
                {summary.dayFood.slice(0, 6).map((entry) => (
                  <div key={entry.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--text-primary)] truncate">{entry.foodName}</div>
                      <div className="text-[var(--text-muted)] capitalize">
                        {entry.mealCategory} · {entry.grams}g
                      </div>
                    </div>
                    <div className="font-mono-num font-semibold text-right shrink-0 text-emerald-600 dark:text-emerald-400">
                      {entry.calories} kcal
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card tilt className="bg-gradient-to-br from-violet-500/8 via-[var(--bg-surface)] to-cyan-500/8 border-violet-400/25">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold">{t.dashboard.coachHighlights}</h3>
              <button onClick={() => onNavigate('coach')} className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer">
                View all
              </button>
            </div>
            <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
              {highlights.map((h, i) => (
                <li key={i} className="leading-relaxed">
                  · {h}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <p className="text-[11px] text-[var(--text-muted)] pt-1">{t.common.estimatesNote}</p>
    </div>
  );
};
