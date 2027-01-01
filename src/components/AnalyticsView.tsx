import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, FileDown } from 'lucide-react';
import {
  type BodyMeasurementLog,
  type ExerciseLog,
  type FoodDiaryEntry,
  type NutritionGoals,
  type StepLog,
  type UserProfile,
  type WaterLog,
  type WeightLog,
} from '../types/health';
import { generateHealthPDFReport } from '../lib/exports';
import { formatShortDate, getLastNDaysISO, getTodayISO, round0, round1 } from '../lib/utils';
import { Button, Card, SegmentedTabs } from './ui/Primitives';
import { SectionHero3D } from './ui/SectionHero3D';

interface AnalyticsViewProps {
  productName: string;
  profile: UserProfile;
  goals: NutritionGoals;
  foodLogs: FoodDiaryEntry[];
  waterLogs: WaterLog[];
  stepLogs: StepLog[];
  exerciseLogs: ExerciseLog[];
  weightLogs: WeightLog[];
  measurements: BodyMeasurementLog[];
  onFeedback: (msg: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  productName,
  profile,
  goals,
  foodLogs,
  waterLogs,
  stepLogs,
  exerciseLogs,
  weightLogs,
  measurements,
  onFeedback,
}) => {
  const [period, setPeriod] = useState<'7' | '30'>('7');
  const daysCount = Number(period);

  const series = useMemo(() => {
    const dates = getLastNDaysISO(daysCount, getTodayISO());
    return dates.map((d) => {
      const f = foodLogs.filter((x) => x.date === d);
      const w = waterLogs.filter((x) => x.date === d);
      const st = stepLogs.filter((x) => x.date === d);
      const ex = exerciseLogs.filter((x) => x.date === d);
      return {
        date: d,
        label: formatShortDate(d),
        calories: round0(f.reduce((s, x) => s + x.calories, 0)),
        burned: round0(ex.reduce((s, x) => s + x.caloriesBurned, 0)),
        protein: round1(f.reduce((s, x) => s + x.protein, 0)),
        carbs: round1(f.reduce((s, x) => s + x.carbs, 0)),
        fat: round1(f.reduce((s, x) => s + x.fat, 0)),
        waterMl: round0(w.reduce((s, x) => s + x.amountMl, 0)),
        steps: round0(st.reduce((s, x) => s + x.steps, 0)),
      };
    });
  }, [daysCount, foodLogs, waterLogs, stepLogs, exerciseLogs]);

  const averages = useMemo(() => {
    const loggedFoodDays = series.filter((d) => d.calories > 0);
    const loggedWaterDays = series.filter((d) => d.waterMl > 0);
    const loggedStepDays = series.filter((d) => d.steps > 0);
    return {
      avgCal: loggedFoodDays.length ? round0(loggedFoodDays.reduce((s, d) => s + d.calories, 0) / loggedFoodDays.length) : 0,
      avgProtein: loggedFoodDays.length ? round1(loggedFoodDays.reduce((s, d) => s + d.protein, 0) / loggedFoodDays.length) : 0,
      avgWater: loggedWaterDays.length ? round0(loggedWaterDays.reduce((s, d) => s + d.waterMl, 0) / loggedWaterDays.length) : 0,
      avgSteps: loggedStepDays.length ? round0(loggedStepDays.reduce((s, d) => s + d.steps, 0) / loggedStepDays.length) : 0,
      totalBurned: round0(series.reduce((s, d) => s + d.burned, 0)),
    };
  }, [series]);

  const handleDownloadPdf = () => {
    const datesSet = new Set(series.map((s) => s.date));
    generateHealthPDFReport({
      productName,
      profile,
      goals,
      foodLogs: foodLogs.filter((f) => datesSet.has(f.date)),
      waterLogs: waterLogs.filter((w) => datesSet.has(w.date)),
      stepLogs: stepLogs.filter((s) => datesSet.has(s.date)),
      exerciseLogs: exerciseLogs.filter((e) => datesSet.has(e.date)),
      weightLogs,
      measurements,
      rangeLabel: period === '7' ? 'Last 7 Days' : 'Last 30 Days',
    });
    onFeedback('Downloaded PDF health report');
  };

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="analytics"
        eyebrow="Insights & Reports"
        title="Health Analytics"
        subtitle="Compare weekly and monthly calories, separate exercise burn, hydration, steps, and macronutrient trends."
        icon={<BarChart3 className="w-5 h-5" />}
        score={averages.avgCal > 0 ? Math.min(100, Math.round((averages.avgCal / Math.max(1, goals.calorieTarget)) * 100)) : 65}
        stats={[
          { label: 'Avg kcal', value: `${averages.avgCal}` },
          { label: 'Avg Protein', value: `${averages.avgProtein}g` },
          { label: 'Avg Steps', value: averages.avgSteps.toLocaleString() },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          value={period}
          onChange={(v) => setPeriod(v as '7' | '30')}
          options={[
            { value: '7', label: 'Weekly (7 days)' },
            { value: '30', label: 'Monthly (30 days)' },
          ]}
        />
        <Button variant="outline" onClick={handleDownloadPdf}>
          <FileDown className="w-4 h-4 text-blue-500" />
          Download PDF report
        </Button>
      </div>

      {/* Colorful 3D Tilt Average KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card tilt className="bg-gradient-to-br from-blue-500/12 via-[var(--bg-surface)] to-indigo-500/10 border-blue-400/25">
          <div className="text-[11px] font-medium text-blue-700 dark:text-blue-300">Avg Calories / day</div>
          <div className="font-mono-num text-xl font-bold mt-1">{averages.avgCal}</div>
        </Card>
        <Card tilt className="bg-gradient-to-br from-emerald-500/12 via-[var(--bg-surface)] to-teal-500/10 border-emerald-400/25">
          <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Avg Protein / day</div>
          <div className="font-mono-num text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{averages.avgProtein}g</div>
        </Card>
        <Card tilt className="bg-gradient-to-br from-sky-500/12 via-[var(--bg-surface)] to-cyan-500/10 border-sky-400/25">
          <div className="text-[11px] font-medium text-sky-700 dark:text-sky-300">Avg Water / day</div>
          <div className="font-mono-num text-xl font-bold text-sky-600 dark:text-sky-400 mt-1">{averages.avgWater} ml</div>
        </Card>
        <Card tilt className="bg-gradient-to-br from-indigo-500/12 via-[var(--bg-surface)] to-purple-500/10 border-indigo-400/25">
          <div className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">Avg Steps / day</div>
          <div className="font-mono-num text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">{averages.avgSteps.toLocaleString()}</div>
        </Card>
        <Card tilt className="col-span-2 lg:col-span-1 bg-gradient-to-br from-orange-500/12 via-[var(--bg-surface)] to-rose-500/10 border-orange-400/25">
          <div className="text-[11px] font-medium text-orange-700 dark:text-orange-300">Total Exercise Burn</div>
          <div className="font-mono-num text-xl font-bold text-orange-600 dark:text-orange-400 mt-1">~{averages.totalBurned}</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card tilt className="border-blue-400/25">
          <h3 className="text-sm font-bold mb-1">Calories consumed vs exercise burn</h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">Exercise calories remain displayed separately for transparency.</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="anCalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                  <linearGradient id="anBurnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" />
                    <stop offset="100%" stopColor="#f43f5e" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface-solid)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="calories" name="Consumed (kcal)" fill="url(#anCalGrad)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="burned" name="Exercise burn (kcal)" fill="url(#anBurnGrad)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card tilt className="border-purple-400/25">
          <h3 className="text-sm font-bold mb-1">Macronutrient trends (g)</h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">Daily protein, carbohydrates, and fat recorded.</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="anProtArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="anCarbArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="anFatArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface-solid)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="protein" name="Protein (g)" stroke="#10b981" strokeWidth={2} fill="url(#anProtArea)" />
                <Area type="monotone" dataKey="carbs" name="Carbs (g)" stroke="#3b82f6" strokeWidth={2} fill="url(#anCarbArea)" />
                <Area type="monotone" dataKey="fat" name="Fat (g)" stroke="#f59e0b" strokeWidth={2} fill="url(#anFatArea)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};
