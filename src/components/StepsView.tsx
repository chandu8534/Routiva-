import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Footprints, Target, Trash2 } from 'lucide-react';
import { type NutritionGoals, type StepLog, type UserProfile } from '../types/health';
import { db } from '../db/database';
import { estimateStepDistanceKm } from '../lib/calculations';
import { formatShortDate, getLastNDaysISO, round0, round1 } from '../lib/utils';
import { Button, Card, ProgressRing } from './ui/Primitives';
import { FieldInput, FormAlert, FormCard, FormField, SubmitButton } from './ui/FormKit';
import { SectionHero3D } from './ui/SectionHero3D';

interface StepsViewProps {
  selectedDate: string;
  profile: UserProfile;
  goals: NutritionGoals;
  stepLogs: StepLog[];
  onFeedback: (msg: string) => void;
}

export const StepsView: React.FC<StepsViewProps> = ({
  selectedDate,
  profile,
  goals,
  stepLogs,
  onFeedback,
}) => {
  const [stepsInput, setStepsInput] = useState('2000');
  const [goalInput, setGoalInput] = useState(String(goals.stepGoal));
  const [error, setError] = useState<string | null>(null);
  const [savingGoal, setSavingGoal] = useState(false);
  const [savedGoal, setSavedGoal] = useState(false);

  const dayLogs = useMemo(
    () => stepLogs.filter((s) => s.date === selectedDate).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [stepLogs, selectedDate]
  );

  const totalSteps = round0(dayLogs.reduce((s, l) => s + l.steps, 0));
  const totalDistance = round1(dayLogs.reduce((s, l) => s + l.distanceKm, 0));

  const chartData = useMemo(
    () =>
      getLastNDaysISO(7, selectedDate).map((d) => ({
        label: formatShortDate(d),
        steps: round0(stepLogs.filter((l) => l.date === d).reduce((s, l) => s + l.steps, 0)),
      })),
    [stepLogs, selectedDate]
  );

  const addSteps = async (count: number) => {
    setError(null);
    if (!Number.isFinite(count) || count < 50 || count > 100000) {
      setError('Enter between 50 and 100,000 steps.');
      return;
    }
    await db.stepLogs.add({
      date: selectedDate,
      steps: Math.round(count),
      distanceKm: estimateStepDistanceKm(count, profile.heightCm),
      source: 'manual',
      timestamp: new Date().toISOString(),
    });
    onFeedback(`Added ${Math.round(count).toLocaleString()} steps`);
  };

  const saveStepGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(goalInput);
    if (!Number.isFinite(num) || num < 1000 || num > 50000) {
      setError('Daily step goal should be between 1,000 and 50,000.');
      return;
    }
    setSavingGoal(true);
    setError(null);
    try {
      const val = Math.round(num);
      await db.nutritionGoals.put({ ...goals, stepGoal: val, customOverride: true, updatedAt: new Date().toISOString() });
      setSavedGoal(true);
      onFeedback(`Updated step goal to ${val.toLocaleString()}`);
      window.setTimeout(() => setSavedGoal(false), 1600);
    } finally {
      setSavingGoal(false);
    }
  };

  const sensorAvailable = typeof window !== 'undefined' && 'DeviceMotionEvent' in window;

  const stepPct = Math.min(100, Math.round((totalSteps / Math.max(1, goals.stepGoal)) * 100));

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="steps"
        eyebrow="Daily Stride"
        title="Step Counter & Distance"
        subtitle="Track daily steps, estimated walking distance from your height, and weekly momentum."
        icon={<Footprints className="w-5 h-5" />}
        score={stepPct}
        stats={[
          { label: 'Today', value: totalSteps.toLocaleString() },
          { label: 'Distance', value: `~${totalDistance} km` },
          { label: 'Goal', value: goals.stepGoal.toLocaleString() },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <FormCard
          tone="indigo"
          className="lg:col-span-5"
          icon={<Footprints className="w-5 h-5" />}
          title="Log daily steps"
          description="Use quick presets or type your exact step count."
          badge={`${stepPct}%`}
        >
          <div className="flex flex-col items-center gap-4">
            <ProgressRing
              value={totalSteps}
              max={goals.stepGoal}
              size={152}
              strokeWidth={13}
              gradientColors={['#6366f1', '#ec4899']}
              label={totalSteps.toLocaleString()}
              sublabel={`of ${goals.stepGoal.toLocaleString()}`}
            />
            <div className="text-xs text-[var(--text-muted)] font-mono-num">
              Est. distance: <strong className="text-[var(--text-primary)]">{totalDistance} km</strong> (height-based stride)
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button size="sm" onClick={() => addSteps(1000)}><Footprints className="w-3.5 h-3.5" /> +1,000</Button>
              <Button size="sm" variant="outline" onClick={() => addSteps(2500)}>+2,500</Button>
              <Button size="sm" variant="outline" onClick={() => addSteps(5000)}>+5,000</Button>
            </div>
            {error && <FormAlert variant="error" className="w-full">{error}</FormAlert>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void addSteps(Number(stepsInput));
              }}
              className="w-full pt-4 border-t border-[var(--border-color)]"
              noValidate
            >
              <FormField htmlFor="st-manual" label="Custom step count">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <FieldInput
                      id="st-manual"
                      type="number"
                      inputMode="numeric"
                      min={50}
                      step={100}
                      leftIcon={<Footprints className="w-4 h-4" />}
                      unit="steps"
                      value={stepsInput}
                      onChange={(e) => { setStepsInput(e.target.value); setError(null); }}
                    />
                  </div>
                  <SubmitButton icon={<Footprints className="w-4 h-4" />}>Add</SubmitButton>
                </div>
              </FormField>
            </form>
          </div>
        </FormCard>

        <FormCard
          tone="violet"
          className="lg:col-span-7 space-y-4"
          icon={<Target className="w-5 h-5" />}
          title="7-day step analytics"
          description={
            sensorAvailable
              ? 'Manual entry active. Continuous background pedometer requires a native mobile bridge.'
              : 'Manual entry mode — this browser does not expose a hardware step sensor.'
          }
        >
          <form onSubmit={saveStepGoal} className="flex flex-col sm:flex-row sm:items-end gap-2.5" noValidate>
            <FormField htmlFor="st-goal" label="Daily step goal" className="sm:w-56">
              <FieldInput
                id="st-goal"
                type="number"
                inputMode="numeric"
                min={1000}
                max={50000}
                step={500}
                leftIcon={<Target className="w-4 h-4" />}
                unit="steps"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
              />
            </FormField>
            <SubmitButton
              loading={savingGoal}
              saved={savedGoal}
              savedLabel="Goal Updated"
              variant="secondary"
              fullWidthMobile
            >
              Update Goal
            </SubmitButton>
          </form>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="stepsBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" />
                    <stop offset="55%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface-solid)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="steps" name="Steps" fill="url(#stepsBarGrad)" radius={[8, 8, 2, 2]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </FormCard>
      </div>

      <Card tilt>
        <h3 className="text-sm font-bold mb-3">Step logs for {selectedDate}</h3>
        {dayLogs.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">No steps logged on this date yet. We never fabricate sensor readings.</p>
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {dayLogs.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-mono-num font-semibold">{l.steps.toLocaleString()} steps</span>
                  <span className="text-xs text-[var(--text-muted)] ml-2 font-mono-num">
                    ~{l.distanceKm} km · {l.source}
                  </span>
                </div>
                <button
                  onClick={() => l.id && db.stepLogs.delete(l.id)}
                  aria-label="Delete step log"
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
