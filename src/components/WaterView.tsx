import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Droplets, Target, Trash2 } from 'lucide-react';
import { type NutritionGoals, type WaterLog } from '../types/health';
import { db } from '../db/database';
import { formatShortDate, getLastNDaysISO, round0 } from '../lib/utils';
import { Button, Card, ProgressRing } from './ui/Primitives';
import { FieldInput, FormAlert, FormCard, FormField, SubmitButton } from './ui/FormKit';
import { SectionHero3D } from './ui/SectionHero3D';

interface WaterViewProps {
  selectedDate: string;
  goals: NutritionGoals;
  waterLogs: WaterLog[];
  onFeedback: (msg: string) => void;
}

export const WaterView: React.FC<WaterViewProps> = ({ selectedDate, goals, waterLogs, onFeedback }) => {
  const [customMl, setCustomMl] = useState('300');
  const [targetEdit, setTargetEdit] = useState(String(goals.waterMl));
  const [error, setError] = useState<string | null>(null);
  const [savingTarget, setSavingTarget] = useState(false);
  const [savedTarget, setSavedTarget] = useState(false);

  const dayLogs = useMemo(
    () => waterLogs.filter((w) => w.date === selectedDate).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [waterLogs, selectedDate]
  );
  const totalMl = round0(dayLogs.reduce((s, w) => s + w.amountMl, 0));

  const chartData = useMemo(
    () =>
      getLastNDaysISO(7, selectedDate).map((d) => ({
        label: formatShortDate(d),
        ml: round0(waterLogs.filter((w) => w.date === d).reduce((s, w) => s + w.amountMl, 0)),
      })),
    [waterLogs, selectedDate]
  );

  const addWater = async (ml: number) => {
    setError(null);
    if (!Number.isFinite(ml) || ml < 25 || ml > 5000) {
      setError('Enter an amount between 25 ml and 5,000 ml.');
      return;
    }
    await db.waterLogs.add({ date: selectedDate, amountMl: Math.round(ml), timestamp: new Date().toISOString() });
    onFeedback(`Added ${Math.round(ml)} ml water`);
  };

  const saveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(targetEdit);
    if (!Number.isFinite(num) || num < 500 || num > 8000) {
      setError('Daily water target should be between 500 ml and 8,000 ml.');
      return;
    }
    setSavingTarget(true);
    setError(null);
    try {
      const val = Math.round(num);
      await db.nutritionGoals.put({ ...goals, waterMl: val, customOverride: true, updatedAt: new Date().toISOString() });
      setSavedTarget(true);
      onFeedback(`Updated water target to ${val} ml`);
      window.setTimeout(() => setSavedTarget(false), 1600);
    } finally {
      setSavingTarget(false);
    }
  };

  const waterPct = Math.min(100, Math.round((totalMl / Math.max(1, goals.waterMl)) * 100));

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="water"
        eyebrow="Hydration Engine"
        title="Water Intake Tracker"
        subtitle="Stay refreshed with one-tap quick logging, custom daily targets, and your 7-day hydration trend."
        icon={<Droplets className="w-5 h-5" />}
        score={waterPct}
        stats={[
          { label: 'Today', value: `${totalMl} ml` },
          { label: 'Goal', value: `${goals.waterMl} ml` },
          { label: 'Progress', value: `${waterPct}%` },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <FormCard
          tone="sky"
          className="lg:col-span-5"
          icon={<Droplets className="w-5 h-5" />}
          title="Log water intake"
          description="Tap a preset or enter a custom glass or bottle volume."
          badge={`${waterPct}%`}
        >
          <div className="flex flex-col items-center gap-5">
            <ProgressRing
              value={totalMl}
              max={goals.waterMl}
              size={152}
              strokeWidth={13}
              gradientColors={['#0ea5e9', '#6366f1']}
              label={`${totalMl}`}
              sublabel={`of ${goals.waterMl} ml`}
            />
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => addWater(250)}><Droplets className="w-4 h-4" /> +250 ml</Button>
              <Button variant="outline" onClick={() => addWater(500)}>+500 ml</Button>
              <Button variant="outline" onClick={() => addWater(1000)}>+1 L</Button>
            </div>
            {error && <FormAlert variant="error" className="w-full">{error}</FormAlert>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void addWater(Number(customMl));
              }}
              className="w-full pt-4 border-t border-[var(--border-color)] space-y-3"
              noValidate
            >
              <FormField htmlFor="wt-custom" label="Custom amount" hint="Typical glass ≈ 250 ml · Bottle ≈ 750 ml">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <FieldInput
                      id="wt-custom"
                      type="number"
                      inputMode="numeric"
                      min={25}
                      max={5000}
                      step={25}
                      leftIcon={<Droplets className="w-4 h-4" />}
                      unit="ml"
                      value={customMl}
                      onChange={(e) => {
                        setCustomMl(e.target.value);
                        if (error) setError(null);
                      }}
                    />
                  </div>
                  <SubmitButton icon={<Droplets className="w-4 h-4" />}>Add</SubmitButton>
                </div>
              </FormField>
            </form>
          </div>
        </FormCard>

        <FormCard
          tone="blue"
          className="lg:col-span-7 flex flex-col gap-4"
          icon={<Target className="w-5 h-5" />}
          title="7-day hydration history"
          description={`Current daily goal: ${goals.waterMl.toLocaleString()} ml / day`}
        >
          <form onSubmit={saveTarget} className="flex flex-col sm:flex-row sm:items-end gap-2.5" noValidate>
            <FormField htmlFor="wt-target" label="Custom daily water goal" className="sm:w-56">
              <FieldInput
                id="wt-target"
                type="number"
                inputMode="numeric"
                min={500}
                max={8000}
                step={100}
                leftIcon={<Target className="w-4 h-4" />}
                unit="ml"
                value={targetEdit}
                onChange={(e) => setTargetEdit(e.target.value)}
              />
            </FormField>
            <SubmitButton
              loading={savingTarget}
              saved={savedTarget}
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
                  <linearGradient id="waterBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" />
                    <stop offset="55%" stopColor="#0ea5e9" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface-solid)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="ml" name="Water (ml)" fill="url(#waterBarGrad)" radius={[8, 8, 2, 2]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </FormCard>
      </div>

      <Card tilt>
        <h3 className="text-sm font-bold mb-3">Entries for {selectedDate}</h3>
        {dayLogs.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">No water logged on this date yet.</p>
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {dayLogs.map((w) => (
              <div key={w.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-mono-num font-semibold">{w.amountMl} ml</span>
                  <span className="text-xs text-[var(--text-muted)] ml-2">
                    {new Date(w.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <button
                  onClick={() => w.id && db.waterLogs.delete(w.id)}
                  aria-label="Delete water entry"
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
