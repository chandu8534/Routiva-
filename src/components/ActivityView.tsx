import React, { useMemo, useState } from 'react';
import { Activity, Clock, Dumbbell, Flame, Gauge, MapPin, RotateCcw, StickyNote, Trash2 } from 'lucide-react';
import {
  type ExerciseLog,
  type ExerciseType,
  type IntensityLevel,
  type NutritionGoals,
  type UserProfile,
} from '../types/health';
import { db } from '../db/database';
import { estimateExerciseCalories } from '../lib/calculations';
import { getLastNDaysISO, round0, round1 } from '../lib/utils';
import { Button, Card, ProgressBar } from './ui/Primitives';
import { FieldInput, FieldSelect, FormAlert, FormCard, FormField, SubmitButton } from './ui/FormKit';
import { SectionHero3D } from './ui/SectionHero3D';

interface ActivityViewProps {
  selectedDate: string;
  profile: UserProfile;
  goals: NutritionGoals;
  exerciseLogs: ExerciseLog[];
  onFeedback: (msg: string) => void;
}

const EXERCISE_OPTIONS: Array<{ value: ExerciseType; label: string }> = [
  { value: 'walking', label: 'Walking' },
  { value: 'running', label: 'Running' },
  { value: 'cycling', label: 'Cycling' },
  { value: 'gym', label: 'Gym workout' },
  { value: 'strength', label: 'Strength training' },
  { value: 'yoga', label: 'Yoga' },
  { value: 'swimming', label: 'Swimming' },
  { value: 'custom', label: 'Custom exercise' },
];

export const ActivityView: React.FC<ActivityViewProps> = ({
  selectedDate,
  profile,
  goals,
  exerciseLogs,
  onFeedback,
}) => {
  const [type, setType] = useState<ExerciseType>('walking');
  const [customName, setCustomName] = useState('');
  const [duration, setDuration] = useState(30);
  const [intensity, setIntensity] = useState<IntensityLevel>('moderate');
  const [distanceKm, setDistanceKm] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewCalories = estimateExerciseCalories(type, intensity, Math.max(1, duration), profile.currentWeightKg);

  const stats = useMemo(() => {
    const dayLogs = exerciseLogs.filter((e) => e.date === selectedDate);
    const dayMin = round0(dayLogs.reduce((s, e) => s + e.durationMinutes, 0));
    const dayCal = round0(dayLogs.reduce((s, e) => s + e.caloriesBurned, 0));
    const weekDates = new Set(getLastNDaysISO(7, selectedDate));
    const weekLogs = exerciseLogs.filter((e) => weekDates.has(e.date));
    const weekMin = round0(weekLogs.reduce((s, e) => s + e.durationMinutes, 0));
    const weekCal = round0(weekLogs.reduce((s, e) => s + e.caloriesBurned, 0));
    return { dayLogs, dayMin, dayCal, weekMin, weekCal, weekCount: weekLogs.length };
  }, [exerciseLogs, selectedDate]);

  const handleReset = () => {
    setType('walking');
    setCustomName('');
    setDuration(30);
    setIntensity('moderate');
    setDistanceKm('');
    setNotes('');
    setError(null);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    if (!Number.isFinite(duration) || duration < 1 || duration > 480) {
      setError('Enter a workout duration between 1 and 480 minutes.');
      return;
    }
    if (type === 'custom' && !customName.trim()) {
      setError('Give your custom exercise a name.');
      return;
    }
    setSaving(true);
    try {
      await db.exerciseLogs.add({
        date: selectedDate,
        type,
        customName: type === 'custom' ? customName.trim() : undefined,
        durationMinutes: Math.round(duration),
        intensity,
        distanceKm: distanceKm ? Math.max(0, round1(Number(distanceKm))) : undefined,
        caloriesBurned: previewCalories,
        notes: notes.trim() || undefined,
        timestamp: new Date().toISOString(),
      });
      setCustomName('');
      setDistanceKm('');
      setNotes('');
      setSaved(true);
      onFeedback(`Logged ${duration} min ${type} (~${previewCalories} kcal separate)`);
      window.setTimeout(() => setSaved(false), 1800);
    } catch {
      setError('Could not save workout. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const weekPct = Math.min(100, Math.round((stats.weekMin / Math.max(1, goals.weeklyExerciseMinutes)) * 100));

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="activity"
        eyebrow="Movement & Workouts"
        title="Exercise Tracker"
        subtitle="Log workouts, duration, intensity, and distance. Exercise burn is estimated with MET values and kept separate from food calories."
        icon={<Flame className="w-5 h-5" />}
        score={weekPct}
        stats={[
          { label: 'Today', value: `${stats.dayMin} min` },
          { label: '7-Day Total', value: `${stats.weekMin} min` },
          { label: '7-Day Burn', value: `~${stats.weekCal} kcal` },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <FormCard
          tone="orange"
          className="lg:col-span-6"
          icon={<Dumbbell className="w-5 h-5" />}
          title="Log exercise session"
          description="MET-based burn estimate stays separate from your food calorie target."
          badge={`~${previewCalories} kcal`}
        >
          <form onSubmit={handleAdd} className="space-y-4" noValidate>
            {error && <FormAlert variant="error">{error}</FormAlert>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FormField htmlFor="ex-type" label="Exercise type" required>
                <FieldSelect id="ex-type" leftIcon={<Activity className="w-4 h-4" />} value={type} onChange={(e) => { setType(e.target.value as ExerciseType); setError(null); }}>
                  {EXERCISE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </FieldSelect>
              </FormField>
              <FormField htmlFor="ex-int" label="Intensity" required>
                <FieldSelect id="ex-int" leftIcon={<Gauge className="w-4 h-4" />} value={intensity} onChange={(e) => setIntensity(e.target.value as IntensityLevel)}>
                  <option value="low">Low effort</option>
                  <option value="moderate">Moderate effort</option>
                  <option value="high">High effort</option>
                </FieldSelect>
              </FormField>

              {type === 'custom' && (
                <FormField htmlFor="ex-custom" label="Custom exercise name" required className="sm:col-span-2">
                  <FieldInput id="ex-custom" leftIcon={<Dumbbell className="w-4 h-4" />} value={customName} onChange={(e) => { setCustomName(e.target.value); setError(null); }} placeholder="e.g. Badminton, Zumba, Hiking" />
                </FormField>
              )}

              <FormField htmlFor="ex-dur" label="Duration" required>
                <FieldInput id="ex-dur" type="number" inputMode="numeric" min={1} max={480} leftIcon={<Clock className="w-4 h-4" />} unit="min" value={duration} onChange={(e) => { setDuration(Number(e.target.value)); setError(null); }} />
              </FormField>
              <FormField htmlFor="ex-dist" label="Distance" optional>
                <FieldInput id="ex-dist" type="number" inputMode="decimal" step="0.1" min={0} max={200} leftIcon={<MapPin className="w-4 h-4" />} unit="km" value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} placeholder="e.g. 3.5" />
              </FormField>
            </div>

            <FormField htmlFor="ex-notes" label="Session notes" optional>
              <FieldInput id="ex-notes" leftIcon={<StickyNote className="w-4 h-4" />} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Felt energized, light knee stretch" />
            </FormField>

            <div className="rounded-2xl bg-orange-500/10 border border-orange-400/25 px-4 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-[var(--text-secondary)]">Estimated energy burn</div>
              <div className="font-mono-num text-lg font-bold text-orange-600 dark:text-orange-400">~{previewCalories} kcal</div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <SubmitButton className="flex-1" loading={saving} saved={saved} savedLabel="Workout Saved" icon={<Activity className="w-4 h-4" />}>
                Save Workout
              </SubmitButton>
              <Button type="button" variant="ghost" onClick={handleReset} className="justify-center min-h-[44px]">
                <RotateCcw className="w-4 h-4" />
                Reset
              </Button>
            </div>
          </form>
        </FormCard>

        <div className="lg:col-span-6 space-y-4">
          <Card tilt className="bg-gradient-to-br from-orange-500/12 via-[var(--bg-surface)] to-rose-500/12 border-orange-400/30">
            <h3 className="text-sm font-bold mb-3">Weekly activity progress</h3>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">Today</div>
                <div className="font-mono-num text-xl font-bold">{stats.dayMin} min</div>
                <div className="text-[11px] text-[var(--text-muted)]">~{stats.dayCal} kcal</div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">7-Day Total</div>
                <div className="font-mono-num text-xl font-bold text-rose-600 dark:text-rose-400">{stats.weekMin} min</div>
                <div className="text-[11px] text-[var(--text-muted)]">{stats.weekCount} sessions</div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">7-Day Burn</div>
                <div className="font-mono-num text-xl font-bold text-orange-600 dark:text-orange-400">~{stats.weekCal}</div>
                <div className="text-[11px] text-[var(--text-muted)]">kcal separate</div>
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Weekly goal</span>
                <span className="font-mono-num font-semibold">{stats.weekMin} / {goals.weeklyExerciseMinutes} min</span>
              </div>
              <ProgressBar value={stats.weekMin} max={goals.weeklyExerciseMinutes} gradient="linear-gradient(90deg, #f97316, #f43f5e)" height={8} />
            </div>
          </Card>

          <Card tilt className="bg-[var(--bg-subtle)]/60">
            <h4 className="text-xs font-semibold text-[var(--text-primary)]">Native Health Sync Note</h4>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Google Health Connect and Apple Health require native Android/iOS platform bridges (e.g., Capacitor or native mobile apps) and cannot be accessed directly by a standard browser PWA. This app never generates fake sensor workouts.
            </p>
          </Card>
        </div>
      </div>

      <Card tilt>
        <h3 className="text-sm font-bold mb-3">Workouts on {selectedDate}</h3>
        {stats.dayLogs.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">No exercise sessions recorded on this date yet.</p>
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {stats.dayLogs.map((ex) => (
              <div key={ex.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium capitalize flex items-center gap-2">
                    <Flame className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span className="truncate">{ex.customName || ex.type}</span>
                  </div>
                  <div className="text-xs text-[var(--text-muted)] font-mono-num mt-0.5">
                    {ex.durationMinutes} min · {ex.intensity} intensity{ex.distanceKm ? ` · ${ex.distanceKm} km` : ''}{ex.notes ? ` · ${ex.notes}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num font-semibold text-orange-600 dark:text-orange-400">~{ex.caloriesBurned} kcal</span>
                  <button
                    onClick={() => ex.id && db.exerciseLogs.delete(ex.id)}
                    aria-label="Delete exercise log"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
