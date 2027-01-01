import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, Percent, RotateCcw, Scale, StickyNote, Trash2 } from 'lucide-react';
import { type UserProfile, type WeightLog } from '../types/health';
import { db } from '../db/database';
import {
  calculateBMI,
  getBMICategory,
  getHealthyWeightRange,
  predictTransformation,
} from '../lib/calculations';
import { formatShortDate, getTodayISO, round1 } from '../lib/utils';
import { Button, Card, ProgressBar, SegmentedTabs } from './ui/Primitives';
import { FieldInput, FormAlert, FormCard, FormField, SubmitButton } from './ui/FormKit';
import { SectionHero3D } from './ui/SectionHero3D';

interface WeightViewProps {
  profile: UserProfile;
  weightLogs: WeightLog[];
  onFeedback: (msg: string) => void;
}

export const WeightView: React.FC<WeightViewProps> = ({ profile, weightLogs, onFeedback }) => {
  const [date, setDate] = useState(getTodayISO());
  const [weightKg, setWeightKg] = useState(String(profile.currentWeightKg));
  const [bodyFat, setBodyFat] = useState('');
  const [notes, setNotes] = useState('');
  const [range, setRange] = useState('30');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sorted = useMemo(() => [...weightLogs].sort((a, b) => a.date.localeCompare(b.date)), [weightLogs]);

  const prediction = useMemo(
    () =>
      predictTransformation(sorted, profile.startingWeightKg, profile.targetWeightKg, profile.currentWeightKg),
    [sorted, profile.startingWeightKg, profile.targetWeightKg, profile.currentWeightKg]
  );

  const bmi = calculateBMI(prediction.currentWeightKg, profile.heightCm);
  const healthyRange = getHealthyWeightRange(profile.heightCm);

  const chartData = useMemo(() => {
    const days = Number(range);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffISO = cutoff.toISOString().slice(0, 10);
    const filtered = range === 'all' ? sorted : sorted.filter((l) => l.date >= cutoffISO);
    return filtered.map((l) => ({
      date: l.date,
      label: formatShortDate(l.date),
      weight: l.weightKg,
    }));
  }, [sorted, range]);

  const latestEntry = sorted.length > 0 ? sorted[sorted.length - 1] : null;

  const handleReset = () => {
    setDate(getTodayISO());
    setWeightKg(String(latestEntry?.weightKg ?? profile.currentWeightKg));
    setBodyFat('');
    setNotes('');
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    const w = round1(Number(weightKg));
    if (!weightKg.trim() || !Number.isFinite(w) || w < 25 || w > 350) {
      setError('Enter a valid weight between 25 kg and 350 kg.');
      return;
    }
    let bfVal: number | undefined;
    if (bodyFat.trim()) {
      const bfNum = round1(Number(bodyFat));
      if (!Number.isFinite(bfNum) || bfNum < 3 || bfNum > 65) {
        setError('Body fat percentage should be between 3% and 65%.');
        return;
      }
      bfVal = bfNum;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      await db.weightLogs.add({
        date,
        weightKg: w,
        bodyFatPercent: bfVal,
        notes: notes.trim() || undefined,
        timestamp: now,
      });
      if (date >= (latestEntry?.date ?? '')) {
        await db.userProfiles.put({ ...profile, currentWeightKg: w, updatedAt: now });
      }
      setBodyFat('');
      setNotes('');
      setSaved(true);
      onFeedback(`Saved weight: ${w} kg`);
      window.setTimeout(() => setSaved(false), 1800);
    } catch {
      setError('Could not save your weight entry. Please try again — your values are preserved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="weight"
        eyebrow="Body Transformation"
        title="Weight & Trend Tracker"
        subtitle="Track weigh-ins, BMI context, healthy weight range, and adaptive transformation forecasts."
        icon={<Scale className="w-5 h-5" />}
        score={Math.max(15, Math.min(100, prediction.progressPercent || 25))}
        stats={[
          { label: 'Current', value: `${prediction.currentWeightKg} kg` },
          { label: 'Target', value: `${prediction.targetWeightKg} kg` },
          { label: 'BMI', value: `${bmi}` },
          { label: 'Progress', value: `${prediction.progressPercent}%` },
        ]}
      />

      {/* Colorful 3D Tilt KPI Prediction Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card tilt className="bg-gradient-to-br from-slate-500/8 via-[var(--bg-surface)] to-sky-500/8 border-slate-400/25">
          <div className="text-[11px] font-medium text-[var(--text-muted)]">Starting</div>
          <div className="font-mono-num text-xl font-bold mt-1">{prediction.startingWeightKg} kg</div>
        </Card>
        <Card tilt className="bg-gradient-to-br from-emerald-500/12 via-[var(--bg-surface)] to-teal-500/12 border-emerald-400/30">
          <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Current</div>
          <div className="font-mono-num text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{prediction.currentWeightKg} kg</div>
        </Card>
        <Card tilt className="bg-gradient-to-br from-sky-500/12 via-[var(--bg-surface)] to-cyan-500/12 border-sky-400/30">
          <div className="text-[11px] font-medium text-sky-700 dark:text-sky-300">Target</div>
          <div className="font-mono-num text-xl font-bold mt-1">{prediction.targetWeightKg} kg</div>
        </Card>
        <Card tilt className="bg-gradient-to-br from-violet-500/10 via-[var(--bg-surface)] to-indigo-500/10 border-violet-400/25">
          <div className="text-[11px] font-medium text-violet-700 dark:text-violet-300">BMI (approx.)</div>
          <div className="font-mono-num text-xl font-bold mt-1">{bmi}</div>
          <div className="text-[11px] text-[var(--text-muted)]">{getBMICategory(bmi)}</div>
        </Card>
        <Card tilt className="col-span-2 lg:col-span-1 bg-gradient-to-br from-teal-500/10 via-[var(--bg-surface)] to-emerald-500/10 border-teal-400/25">
          <div className="text-[11px] font-medium text-teal-700 dark:text-teal-300">Healthy range</div>
          <div className="font-mono-num text-base font-bold mt-1">{healthyRange.minKg}–{healthyRange.maxKg} kg</div>
          <div className="text-[11px] text-[var(--text-muted)]">BMI 18.5–24.9</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <FormCard
          tone="emerald"
          className="lg:col-span-4"
          icon={<Scale className="w-5 h-5" />}
          title="Log weight entry"
          description="Record your check-in at a consistent time for cleaner trend tracking."
          badge={latestEntry ? `Last: ${latestEntry.weightKg} kg` : undefined}
        >
          <form onSubmit={handleSave} className="space-y-4" noValidate>
            {error && <FormAlert variant="error">{error}</FormAlert>}

            <FormField htmlFor="wl-date" label="Date" required>
              <FieldInput
                id="wl-date"
                type="date"
                leftIcon={<Calendar className="w-4 h-4" />}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </FormField>

            <FormField
              htmlFor="wl-kg"
              label="Weight"
              required
              badge={latestEntry ? `Latest: ${latestEntry.weightKg} kg (${formatShortDate(latestEntry.date)})` : undefined}
              hint="Tip: Morning weigh-ins after waking give the most consistent baseline."
            >
              <FieldInput
                id="wl-kg"
                type="number"
                inputMode="decimal"
                step="0.1"
                min={25}
                max={350}
                numeric
                leftIcon={<Scale className="w-4 h-4" />}
                unit="kg"
                placeholder="e.g. 72.4"
                value={weightKg}
                hasError={Boolean(error && (!weightKg.trim() || Number(weightKg) < 25 || Number(weightKg) > 350))}
                onChange={(e) => {
                  setWeightKg(e.target.value);
                  if (error) setError(null);
                }}
              />
            </FormField>

            <FormField htmlFor="wl-bf" label="Body fat percentage" optional hint="Helps refine your 3D body visualization.">
              <FieldInput
                id="wl-bf"
                type="number"
                inputMode="decimal"
                step="0.1"
                min={3}
                max={65}
                numeric
                leftIcon={<Percent className="w-4 h-4" />}
                unit="%"
                value={bodyFat}
                onChange={(e) => {
                  setBodyFat(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. 21.5"
              />
            </FormField>

            <FormField htmlFor="wl-notes" label="Notes" optional>
              <FieldInput
                id="wl-notes"
                leftIcon={<StickyNote className="w-4 h-4" />}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Morning weigh-in, post-workout, etc."
                maxLength={120}
              />
            </FormField>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
              <SubmitButton
                className="flex-1"
                loading={saving}
                saved={saved}
                savedLabel="Weight Saved"
                loadingLabel="Saving…"
                icon={<Scale className="w-4 h-4" />}
                disabled={!weightKg.trim()}
              >
                Save Weight
              </SubmitButton>
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={handleReset}
                className="justify-center sm:w-auto min-h-[44px]"
                aria-label="Reset weight form"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </Button>
            </div>
          </form>
        </FormCard>

        <Card tilt className="lg:col-span-8 space-y-4 border-teal-400/25">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">Weight progress trend</h3>
              <p className="text-xs text-[var(--text-muted)]">Dashed line indicates target ({profile.targetWeightKg} kg)</p>
            </div>
            <SegmentedTabs
              value={range}
              onChange={setRange}
              options={[
                { value: '7', label: '7D' },
                { value: '30', label: '30D' },
                { value: '90', label: '90D' },
                { value: 'all', label: 'All' },
              ]}
            />
          </div>

          {chartData.length < 2 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Add at least 2 weight entries on different days to draw your trend curve and estimate a target window.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weightLineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="50%" stopColor="#0ea5e9" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface-solid)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                  <ReferenceLine y={profile.targetWeightKg} stroke="#10b981" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="url(#weightLineGrad)" strokeWidth={3} dot={{ r: 4, fill: '#0ea5e9' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Transformation Prediction Engine */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 via-cyan-500/8 to-indigo-500/10 border border-emerald-400/20 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[var(--text-primary)]">Transformation projection</span>
              <span className="font-mono-num text-emerald-600 dark:text-emerald-400 font-bold">{prediction.progressPercent}% toward target</span>
            </div>
            <ProgressBar value={prediction.progressPercent} max={100} gradient="linear-gradient(90deg, #10b981, #0ea5e9, #6366f1)" height={8} />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs font-mono-num">
              <div><div className="text-[11px] text-[var(--text-muted)] font-sans">Total change</div><div className="font-semibold">{prediction.totalChangeKg > 0 ? '+' : ''}{prediction.totalChangeKg} kg</div></div>
              <div><div className="text-[11px] text-[var(--text-muted)] font-sans">Remaining</div><div className="font-semibold">{prediction.remainingChangeKg} kg</div></div>
              <div><div className="text-[11px] text-[var(--text-muted)] font-sans">Avg weekly</div><div className="font-semibold">{prediction.avgWeeklyChangeKg > 0 ? '+' : ''}{prediction.avgWeeklyChangeKg} kg/wk</div></div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)] font-sans">Est. window</div>
                <div className="font-semibold">
                  {prediction.estimatedDateISO ? `${prediction.estimatedDateISO}${prediction.uncertaintyWeeks ? ` (±${prediction.uncertaintyWeeks}w)` : ''}` : 'Needs trend'}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] leading-snug">
              Estimates shift automatically as new records are added and are never guaranteed dates. Healthy weight change is gradual and non-linear.
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="text-sm font-semibold mb-3">History ({sorted.length} entries)</h3>
        {sorted.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">No weight records yet.</p>
        ) : (
          <div className="divide-y divide-[var(--border-color)] max-h-72 overflow-y-auto">
            {[...sorted].reverse().map((w) => (
              <div key={w.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-mono-num font-semibold">{w.weightKg} kg</span>
                  <span className="text-xs text-[var(--text-muted)] ml-2 font-mono-num">
                    {w.date}{w.bodyFatPercent ? ` · ${w.bodyFatPercent}% BF` : ''}{w.notes ? ` · ${w.notes}` : ''}
                  </span>
                </div>
                <button
                  onClick={() => w.id && db.weightLogs.delete(w.id)}
                  aria-label="Delete weight log"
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
