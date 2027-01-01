import React, { useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Droplets,
  Flame,
  Footprints,
  Plus,
  Scale,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import { type ExerciseType, type IntensityLevel, type NavSection } from '../../types/health';
import { db } from '../../db/database';
import { estimateExerciseCalories, estimateStepDistanceKm } from '../../lib/calculations';
import { Modal } from '../ui/Primitives';
import {
  FieldInput,
  FieldSelect,
  FormAlert,
  FormField,
  FormSection,
  SubmitButton,
} from '../ui/FormKit';

interface QuickAddDrawerProps {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  currentWeightKg: number;
  heightCm: number;
  onNavigate: (section: NavSection) => void;
  onFeedback: (msg: string) => void;
}

export const QuickAddDrawer: React.FC<QuickAddDrawerProps> = ({
  open,
  onClose,
  selectedDate,
  currentWeightKg,
  heightCm,
  onNavigate,
  onFeedback,
}) => {
  const [steps, setSteps] = useState(1000);
  const [weight, setWeight] = useState(currentWeightKg);
  const [exType, setExType] = useState<ExerciseType>('walking');
  const [exMin, setExMin] = useState(30);
  const [exInt, setExInt] = useState<IntensityLevel>('moderate');
  const [busy, setBusy] = useState<'water' | 'steps' | 'exercise' | 'weight' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const estBurn = useMemo(
    () => estimateExerciseCalories(exType, exInt, Math.max(1, exMin || 0), currentWeightKg),
    [exType, exInt, exMin, currentWeightKg]
  );

  const addWater = async (ml: number) => {
    setError(null);
    setBusy('water');
    try {
      await db.waterLogs.add({ date: selectedDate, amountMl: ml, timestamp: new Date().toISOString() });
      onFeedback(`Added ${ml} ml water`);
      onClose();
    } finally {
      setBusy(null);
    }
  };

  const addSteps = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(steps) || steps <= 0) {
      setError('Enter a step count greater than 0.');
      return;
    }
    setError(null);
    setBusy('steps');
    try {
      await db.stepLogs.add({
        date: selectedDate,
        steps: Math.round(steps),
        distanceKm: estimateStepDistanceKm(steps, heightCm),
        source: 'manual',
        timestamp: new Date().toISOString(),
      });
      onFeedback(`Added ${steps.toLocaleString()} steps`);
      onClose();
    } finally {
      setBusy(null);
    }
  };

  const addExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(exMin) || exMin <= 0 || exMin > 480) {
      setError('Enter a workout duration between 1 and 480 minutes.');
      return;
    }
    setError(null);
    setBusy('exercise');
    try {
      await db.exerciseLogs.add({
        date: selectedDate,
        type: exType,
        durationMinutes: exMin,
        intensity: exInt,
        caloriesBurned: estBurn,
        timestamp: new Date().toISOString(),
      });
      onFeedback(`Logged ${exMin} min ${exType} (~${estBurn} kcal separate)`);
      onClose();
    } finally {
      setBusy(null);
    }
  };

  const addWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(weight) || weight < 25 || weight > 350) {
      setError('Enter a valid weight between 25 and 350 kg.');
      return;
    }
    setError(null);
    setBusy('weight');
    try {
      const now = new Date().toISOString();
      await db.weightLogs.add({ date: selectedDate, weightKg: weight, timestamp: now });
      const prof = await db.userProfiles.get('default');
      if (prof) await db.userProfiles.put({ ...prof, currentWeightKg: weight, updatedAt: now });
      onFeedback(`Logged weight: ${weight} kg`);
      onClose();
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick log"
      description={`Fast entry for ${selectedDate}`}
      maxWidth="max-w-lg"
    >
      <div className="space-y-5">
        {error && <FormAlert variant="error">{error}</FormAlert>}

        {/* Quick Meal + Water Presets */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-gradient-to-br from-emerald-500/[0.06] via-[var(--bg-surface-solid)] to-sky-500/[0.06] p-3.5 space-y-2.5">
          <SubmitButton
            type="button"
            fullWidth
            icon={<UtensilsCrossed className="w-4 h-4" />}
            onClick={() => {
              onClose();
              onNavigate('food_diary');
            }}
          >
            Log a meal in Food Diary
          </SubmitButton>
          <div className="grid grid-cols-3 gap-2">
            {[250, 500, 1000].map((ml) => (
              <button
                key={ml}
                type="button"
                disabled={busy !== null}
                onClick={() => addWater(ml)}
                className="min-h-[42px] rounded-xl border border-sky-500/25 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-semibold font-mono-num inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                <Droplets className="w-3.5 h-3.5" />+{ml === 1000 ? '1 L' : `${ml} ml`}
              </button>
            ))}
          </div>
        </div>

        {/* Steps Mini-Form */}
        <form onSubmit={addSteps} className="pt-3 border-t border-[var(--border-color)]">
          <FormSection icon={<Footprints className="w-3.5 h-3.5" />} title="Add steps">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <FieldInput
                  type="number"
                  inputMode="numeric"
                  min={100}
                  step={250}
                  leftIcon={<Footprints className="w-4 h-4" />}
                  unit="steps"
                  value={steps}
                  onChange={(e) => setSteps(Math.max(0, Number(e.target.value)))}
                />
              </div>
              <SubmitButton
                variant="secondary"
                loading={busy === 'steps'}
                loadingLabel="Adding…"
                icon={<Plus className="w-4 h-4" />}
              >
                Add steps
              </SubmitButton>
            </div>
          </FormSection>
        </form>

        {/* Exercise Mini-Form */}
        <form onSubmit={addExercise} className="pt-3 border-t border-[var(--border-color)]">
          <FormSection
            icon={<Activity className="w-3.5 h-3.5" />}
            title="Log exercise"
            description={`Estimated burn: ~${estBurn} kcal (tracked separately)`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <FormField htmlFor="qa-ex-type" label="Type">
                <FieldSelect
                  id="qa-ex-type"
                  value={exType}
                  onChange={(e) => setExType(e.target.value as ExerciseType)}
                >
                  <option value="walking">Walking</option>
                  <option value="running">Running</option>
                  <option value="cycling">Cycling</option>
                  <option value="gym">Gym</option>
                  <option value="strength">Strength</option>
                  <option value="yoga">Yoga</option>
                  <option value="swimming">Swimming</option>
                </FieldSelect>
              </FormField>
              <FormField htmlFor="qa-ex-min" label="Duration">
                <FieldInput
                  id="qa-ex-min"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={360}
                  leftIcon={<Clock className="w-4 h-4" />}
                  unit="min"
                  value={exMin}
                  onChange={(e) => setExMin(Math.max(1, Number(e.target.value)))}
                />
              </FormField>
              <FormField htmlFor="qa-ex-int" label="Intensity">
                <FieldSelect
                  id="qa-ex-int"
                  leftIcon={<Zap className="w-4 h-4" />}
                  value={exInt}
                  onChange={(e) => setExInt(e.target.value as IntensityLevel)}
                >
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                </FieldSelect>
              </FormField>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-num text-orange-600 dark:text-orange-400">
                <Flame className="w-3.5 h-3.5" />~{estBurn} kcal
              </span>
              <SubmitButton
                variant="secondary"
                loading={busy === 'exercise'}
                loadingLabel="Logging…"
                icon={<Activity className="w-4 h-4" />}
                fullWidthMobile={false}
              >
                Log workout
              </SubmitButton>
            </div>
          </FormSection>
        </form>

        {/* Weight Mini-Form */}
        <form onSubmit={addWeight} className="pt-3 border-t border-[var(--border-color)]">
          <FormSection icon={<Scale className="w-3.5 h-3.5" />} title="Log weight">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <FieldInput
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={25}
                  max={350}
                  leftIcon={<Scale className="w-4 h-4" />}
                  unit="kg"
                  value={weight}
                  onChange={(e) => setWeight(Number(e.target.value))}
                />
              </div>
              <SubmitButton
                variant="secondary"
                loading={busy === 'weight'}
                loadingLabel="Saving…"
                icon={<Scale className="w-4 h-4" />}
              >
                Save weight
              </SubmitButton>
            </div>
          </FormSection>
        </form>
      </div>
    </Modal>
  );
};
