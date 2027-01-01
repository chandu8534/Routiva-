import React, { useMemo, useState } from 'react';
import { Compass, Loader2, ShieldCheck } from 'lucide-react';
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
import { predictTransformation } from '../lib/calculations';
import { getLastNDaysISO, getTodayISO, round0, round1 } from '../lib/utils';
import { Button, Card } from './ui/Primitives';
import { SectionHero3D } from './ui/SectionHero3D';

interface CoachViewProps {
  profile: UserProfile;
  goals: NutritionGoals;
  preferences: UserPreferences;
  foodLogs: FoodDiaryEntry[];
  waterLogs: WaterLog[];
  stepLogs: StepLog[];
  exerciseLogs: ExerciseLog[];
  weightLogs: WeightLog[];
  onGrantAiConsent: () => Promise<void>;
}

export const CoachView: React.FC<CoachViewProps> = ({
  profile,
  goals,
  preferences,
  foodLogs,
  waterLogs,
  stepLogs,
  exerciseLogs,
  weightLogs,
  onGrantAiConsent,
}) => {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{ headline: string; tips: string[] } | null>(null);

  const analysis = useMemo(() => {
    const last7 = new Set(getLastNDaysISO(7, getTodayISO()));
    const f7 = foodLogs.filter((f) => last7.has(f.date));
    const w7 = waterLogs.filter((w) => last7.has(w.date));
    const s7 = stepLogs.filter((s) => last7.has(s.date));
    const e7 = exerciseLogs.filter((e) => last7.has(e.date));

    const foodDays = Math.max(1, new Set(f7.map((f) => f.date)).size);
    const waterDays = Math.max(1, new Set(w7.map((w) => w.date)).size);
    const stepDays = Math.max(1, new Set(s7.map((s) => s.date)).size);

    const avgCalories = f7.length ? round0(f7.reduce((s, f) => s + f.calories, 0) / foodDays) : 0;
    const avgProtein = f7.length ? round1(f7.reduce((s, f) => s + f.protein, 0) / foodDays) : 0;
    const avgWaterMl = w7.length ? round0(w7.reduce((s, w) => s + w.amountMl, 0) / waterDays) : 0;
    const avgSteps = s7.length ? round0(s7.reduce((s, st) => s + st.steps, 0) / stepDays) : 0;
    const pred = predictTransformation(weightLogs, profile.startingWeightKg, profile.targetWeightKg, profile.currentWeightKg);

    const rules: Array<{ title: string; detail: string; priority: 'good' | 'focus' | 'info' }> = [];

    if (f7.length === 0) {
      rules.push({
        title: 'Start with simple meal logging',
        detail: 'Log even one meal a day for a few days so your coach can highlight calorie and protein patterns.',
        priority: 'info',
      });
    } else if (avgProtein < goals.proteinGrams * 0.8) {
      rules.push({
        title: 'Your protein intake is below your target',
        detail: `Averaging ${avgProtein}g vs ${goals.proteinGrams}g target. Adding dal, paneer, curd, eggs, roasted chana, or soya chunks can bridge the gap smoothly.`,
        priority: 'focus',
      });
    } else {
      rules.push({
        title: 'Protein consistency looks solid',
        detail: `You are averaging ${avgProtein}g of protein across logged days — right around your ${goals.proteinGrams}g goal.`,
        priority: 'good',
      });
    }

    if (avgWaterMl < goals.waterMl * 0.75) {
      rules.push({
        title: 'Your hydration is incomplete',
        detail: `Averaging ${avgWaterMl} ml of ${goals.waterMl} ml. Try pairing one 250 ml glass with waking up and before each meal.`,
        priority: 'focus',
      });
    } else {
      rules.push({
        title: 'Hydration habit on track',
        detail: `You are averaging ${avgWaterMl} ml on logged days.`,
        priority: 'good',
      });
    }

    if (avgSteps >= goals.stepGoal * 0.85) {
      rules.push({
        title: 'Activity is strong this week',
        detail: `Averaging ${avgSteps.toLocaleString()} steps/day with ${e7.length} exercise session(s) logged.`,
        priority: 'good',
      });
    } else {
      rules.push({
        title: 'Room to add easy daily movement',
        detail: `Averaging ${avgSteps.toLocaleString()} steps vs ${goals.stepGoal.toLocaleString()}. A relaxed 15-minute post-dinner walk adds steady steps.`,
        priority: 'info',
      });
    }

    if (weightLogs.length >= 2) {
      rules.push({
        title: pred.directionAligned ? 'Weight trend moving toward your goal' : 'Weight trend shifted recently',
        detail: `Average weekly change is ${pred.avgWeeklyChangeKg > 0 ? '+' : ''}${pred.avgWeeklyChangeKg} kg/week (${pred.progressPercent}% of target distance covered).`,
        priority: pred.directionAligned ? 'good' : 'info',
      });
    }

    return { avgCalories, avgProtein, avgWaterMl, avgSteps, exerciseSessionsWeek: e7.length, weeklyTrend: pred.avgWeeklyChangeKg, rules };
  }, [foodLogs, waterLogs, stepLogs, exerciseLogs, weightLogs, profile, goals]);

  const handleRequestAI = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/coach/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consentGranted: true,
          language: preferences.language,
          summary: {
            goal: profile.goal,
            avgCalories: analysis.avgCalories,
            calorieTarget: goals.calorieTarget,
            avgProtein: analysis.avgProtein,
            proteinTarget: goals.proteinGrams,
            avgWaterMl: analysis.avgWaterMl,
            waterTargetMl: goals.waterMl,
            avgSteps: analysis.avgSteps,
            stepGoal: goals.stepGoal,
            exerciseSessionsWeek: analysis.exerciseSessionsWeek,
            weightTrendPerWeekKg: analysis.weeklyTrend,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAiError(data.error || 'AI coaching unavailable right now.');
        return;
      }
      setAiResult({ headline: data.headline, tips: data.tips || [] });
    } catch {
      setAiError('Offline or unable to reach the server. Local rule-based insights remain active.');
    } finally {
      setAiLoading(false);
    }
  };

  const priorityStyles = {
    good: 'bg-gradient-to-br from-emerald-500/12 via-[var(--bg-surface)] to-teal-500/10 border-emerald-400/30',
    focus: 'bg-gradient-to-br from-amber-500/12 via-[var(--bg-surface)] to-orange-500/10 border-amber-400/30',
    info: 'bg-gradient-to-br from-violet-500/10 via-[var(--bg-surface)] to-cyan-500/10 border-violet-400/25',
  };

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="coach"
        eyebrow="Personal Guidance"
        title="Fitness Journey Coach"
        subtitle="Generated 100% locally on your device from your last 7 days — no personal records leave your browser."
        icon={<Compass className="w-5 h-5" />}
        score={analysis.avgProtein > 0 ? Math.min(100, Math.round((analysis.avgProtein / Math.max(1, goals.proteinGrams)) * 100)) : 70}
        stats={[
          { label: '7-Day Protein', value: `${analysis.avgProtein}g` },
          { label: '7-Day Water', value: `${analysis.avgWaterMl} ml` },
          { label: 'Workouts', value: `${analysis.exerciseSessionsWeek}` },
        ]}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {analysis.rules.map((r, i) => (
          <Card key={i} tilt className={priorityStyles[r.priority]}>
            <div
              className="text-xs font-bold mb-1"
              style={{ color: r.priority === 'good' ? '#059669' : r.priority === 'focus' ? '#d97706' : '#7c3aed' }}
            >
              {r.priority === 'good' ? 'On track' : r.priority === 'focus' ? 'Suggested focus' : 'Next step'}
            </div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{r.title}</h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">{r.detail}</p>
          </Card>
        ))}
      </div>

      {/* Optional Consent-Gated AI Summary */}
      <Card tilt className="space-y-4 bg-gradient-to-br from-violet-500/10 via-[var(--bg-surface)] to-pink-500/10 border-violet-400/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">Optional AI weekly perspective</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Sends only anonymized 7-day numeric averages (no name, email, or individual meal notes) when you explicitly consent.
            </p>
          </div>
          {!preferences.aiConsentGranted ? (
            <Button size="sm" variant="outline" onClick={onGrantAiConsent}>
              <ShieldCheck className="w-3.5 h-3.5 text-violet-500" />
              Grant AI consent
            </Button>
          ) : (
            <Button size="sm" onClick={handleRequestAI} disabled={aiLoading}>
              {aiLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Generate summary
            </Button>
          )}
        </div>

        {aiError && <p className="text-xs text-rose-600 dark:text-rose-400">{aiError}</p>}

        {aiResult && (
          <div className="p-4 rounded-xl bg-gradient-to-r from-violet-500/15 to-pink-500/15 border border-violet-400/30 space-y-2">
            <div className="text-sm font-bold text-[var(--text-primary)]">{aiResult.headline}</div>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              {aiResult.tips.map((tip, i) => (
                <li key={i}>· {tip}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
};
