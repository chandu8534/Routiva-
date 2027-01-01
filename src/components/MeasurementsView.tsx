import React, { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Calendar, Percent, RotateCcw, Ruler, Tag, Trash2 } from 'lucide-react';
import { type BodyMeasurementLog } from '../types/health';
import { db } from '../db/database';
import { formatShortDate, getTodayISO, round1 } from '../lib/utils';
import { Button, Card } from './ui/Primitives';
import { FieldInput, FormAlert, FormCard, FormField, SubmitButton } from './ui/FormKit';
import { SectionHero3D } from './ui/SectionHero3D';

interface MeasurementsViewProps {
  measurements: BodyMeasurementLog[];
  onFeedback: (msg: string) => void;
}

export const MeasurementsView: React.FC<MeasurementsViewProps> = ({ measurements, onFeedback }) => {
  const [date, setDate] = useState(getTodayISO());
  const [waist, setWaist] = useState('');
  const [chest, setChest] = useState('');
  const [arm, setArm] = useState('');
  const [thigh, setThigh] = useState('');
  const [hip, setHip] = useState('');
  const [neck, setNeck] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [customValue, setCustomValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sorted = useMemo(() => [...measurements].sort((a, b) => a.date.localeCompare(b.date)), [measurements]);
  const first = sorted[0];
  const latest = sorted[sorted.length - 1];

  const handleReset = () => {
    setDate(getTodayISO());
    setWaist('');
    setChest('');
    setArm('');
    setThigh('');
    setHip('');
    setNeck('');
    setBodyFat('');
    setCustomLabel('');
    setCustomValue('');
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    const parseOpt = (v: string) => {
      const n = Number(v);
      return v.trim() && Number.isFinite(n) && n > 0 ? round1(n) : undefined;
    };
    const entry: BodyMeasurementLog = {
      date,
      waistCm: parseOpt(waist),
      chestCm: parseOpt(chest),
      armCm: parseOpt(arm),
      thighCm: parseOpt(thigh),
      hipCm: parseOpt(hip),
      neckCm: parseOpt(neck),
      bodyFatPercent: parseOpt(bodyFat),
      customLabel: customLabel.trim() || undefined,
      customValueCm: parseOpt(customValue),
      timestamp: new Date().toISOString(),
    };
    if (!entry.waistCm && !entry.chestCm && !entry.armCm && !entry.thighCm && !entry.hipCm && !entry.neckCm && !entry.bodyFatPercent && !entry.customValueCm) {
      setError('Enter at least one tape measurement or body fat percentage to save.');
      return;
    }
    if (entry.bodyFatPercent !== undefined && (entry.bodyFatPercent < 3 || entry.bodyFatPercent > 65)) {
      setError('Body fat percentage should be between 3% and 65%.');
      return;
    }
    setSaving(true);
    try {
      await db.bodyMeasurements.add(entry);
      setWaist('');
      setChest('');
      setArm('');
      setThigh('');
      setHip('');
      setNeck('');
      setBodyFat('');
      setCustomLabel('');
      setCustomValue('');
      setSaved(true);
      onFeedback('Saved body measurements');
      window.setTimeout(() => setSaved(false), 1800);
    } catch {
      setError('Could not save measurements. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const chartData = sorted.map((m) => ({
    label: formatShortDate(m.date),
    waist: m.waistCm ?? null,
    chest: m.chestCm ?? null,
    hip: m.hipCm ?? null,
  }));

  const comparisonRows: Array<{ label: string; key: keyof BodyMeasurementLog; unit: string }> = [
    { label: 'Waist', key: 'waistCm', unit: 'cm' },
    { label: 'Chest', key: 'chestCm', unit: 'cm' },
    { label: 'Arm', key: 'armCm', unit: 'cm' },
    { label: 'Thigh', key: 'thighCm', unit: 'cm' },
    { label: 'Hip', key: 'hipCm', unit: 'cm' },
    { label: 'Neck', key: 'neckCm', unit: 'cm' },
    { label: 'Body Fat', key: 'bodyFatPercent', unit: '%' },
  ];

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="measurements"
        eyebrow="Body Composition"
        title="Body Measurements"
        subtitle="Track waist, chest, arm, thigh, hip, body fat, and custom tape measurements over time."
        icon={<Ruler className="w-5 h-5" />}
        score={Math.min(100, Math.max(20, sorted.length * 16))}
        stats={[
          { label: 'Entries', value: `${sorted.length}` },
          { label: 'Latest Waist', value: latest?.waistCm ? `${latest.waistCm} cm` : '—' },
          { label: 'Body Fat', value: latest?.bodyFatPercent ? `${latest.bodyFatPercent}%` : '—' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <FormCard
          tone="pink"
          className="lg:col-span-5"
          icon={<Ruler className="w-5 h-5" />}
          title="Record body measurements"
          description="Tape measurements capture progress even when scale weight stays steady."
          badge={sorted.length > 0 ? `${sorted.length} saved` : undefined}
        >
          <form onSubmit={handleSave} className="space-y-4" noValidate>
            {error && <FormAlert variant="error">{error}</FormAlert>}

            <FormField htmlFor="bm-date" label="Date" required>
              <FieldInput
                id="bm-date"
                type="date"
                leftIcon={<Calendar className="w-4 h-4" />}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField htmlFor="bm-waist" label="Waist" badge={latest?.waistCm ? `Last: ${latest.waistCm}` : undefined}>
                <FieldInput id="bm-waist" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="82.0" value={waist} onChange={(e) => { setWaist(e.target.value); setError(null); }} />
              </FormField>
              <FormField htmlFor="bm-chest" label="Chest" badge={latest?.chestCm ? `Last: ${latest.chestCm}` : undefined}>
                <FieldInput id="bm-chest" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="96.0" value={chest} onChange={(e) => { setChest(e.target.value); setError(null); }} />
              </FormField>
              <FormField htmlFor="bm-arm" label="Arm" badge={latest?.armCm ? `Last: ${latest.armCm}` : undefined}>
                <FieldInput id="bm-arm" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="32.0" value={arm} onChange={(e) => { setArm(e.target.value); setError(null); }} />
              </FormField>
              <FormField htmlFor="bm-thigh" label="Thigh" badge={latest?.thighCm ? `Last: ${latest.thighCm}` : undefined}>
                <FieldInput id="bm-thigh" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="54.0" value={thigh} onChange={(e) => { setThigh(e.target.value); setError(null); }} />
              </FormField>
              <FormField htmlFor="bm-hip" label="Hip" badge={latest?.hipCm ? `Last: ${latest.hipCm}` : undefined}>
                <FieldInput id="bm-hip" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="96.0" value={hip} onChange={(e) => { setHip(e.target.value); setError(null); }} />
              </FormField>
              <FormField htmlFor="bm-neck" label="Neck" optional badge={latest?.neckCm ? `Last: ${latest.neckCm}` : undefined}>
                <FieldInput id="bm-neck" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="37.0" value={neck} onChange={(e) => { setNeck(e.target.value); setError(null); }} />
              </FormField>
              <FormField htmlFor="bm-bf" label="Body fat" optional className="col-span-2" badge={latest?.bodyFatPercent ? `Last: ${latest.bodyFatPercent}%` : undefined}>
                <FieldInput id="bm-bf" type="number" inputMode="decimal" step="0.1" min={3} max={65} leftIcon={<Percent className="w-4 h-4" />} unit="%" placeholder="e.g. 21.5" value={bodyFat} onChange={(e) => { setBodyFat(e.target.value); setError(null); }} />
              </FormField>
              <FormField htmlFor="bm-cl" label="Custom label" optional>
                <FieldInput id="bm-cl" leftIcon={<Tag className="w-4 h-4" />} placeholder="e.g. Calf" value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} />
              </FormField>
              <FormField htmlFor="bm-cv" label="Custom value" optional>
                <FieldInput id="bm-cv" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="36.0" value={customValue} onChange={(e) => setCustomValue(e.target.value)} />
              </FormField>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
              <SubmitButton
                className="flex-1"
                loading={saving}
                saved={saved}
                savedLabel="Measurements Saved"
                icon={<Ruler className="w-4 h-4" />}
              >
                Save Measurements
              </SubmitButton>
              <Button type="button" variant="ghost" onClick={handleReset} className="justify-center min-h-[44px]">
                <RotateCcw className="w-4 h-4" />
                Reset
              </Button>
            </div>
          </form>
        </FormCard>

        <div className="lg:col-span-7 space-y-5">
          <Card tilt className="bg-gradient-to-br from-fuchsia-500/8 via-[var(--bg-surface)] to-cyan-500/8 border-violet-400/25">
            <h3 className="text-sm font-bold mb-3">First vs latest comparison</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[var(--text-muted)] text-left">
                    <th className="py-2 font-medium">Measurement</th>
                    <th className="py-2 font-medium text-right">First</th>
                    <th className="py-2 font-medium text-right">Latest</th>
                    <th className="py-2 font-medium text-right">Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] font-mono-num">
                  {comparisonRows.map((row) => {
                    const fVal = first?.[row.key] as number | undefined;
                    const lVal = latest?.[row.key] as number | undefined;
                    const diff = fVal !== undefined && lVal !== undefined ? round1(lVal - fVal) : null;
                    return (
                      <tr key={row.key}>
                        <td className="py-2.5 font-sans font-medium text-[var(--text-primary)]">{row.label}</td>
                        <td className="py-2.5 text-right text-[var(--text-muted)]">{fVal !== undefined ? `${fVal} ${row.unit}` : '—'}</td>
                        <td className="py-2.5 text-right font-semibold">{lVal !== undefined ? `${lVal} ${row.unit}` : '—'}</td>
                        <td className={`py-2.5 text-right ${diff !== null && diff < 0 ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`}>
                          {diff !== null ? `${diff > 0 ? '+' : ''}${diff} ${row.unit}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card tilt className="border-cyan-400/25">
            <h3 className="text-sm font-bold mb-3">Trend graph (cm)</h3>
            {chartData.length < 2 ? (
              <div className="h-44 flex items-center justify-center text-xs text-[var(--text-muted)]">
                Add 2 or more entries to view measurement curves.
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface-solid)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                    <Line connectNulls type="monotone" dataKey="waist" name="Waist" stroke="#d946ef" strokeWidth={2.5} dot={{ r: 3.5 }} />
                    <Line connectNulls type="monotone" dataKey="chest" name="Chest" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 3.5 }} />
                    <Line connectNulls type="monotone" dataKey="hip" name="Hip" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 3.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      </div>

      {sorted.length > 0 && (
        <Card>
          <h3 className="text-sm font-semibold mb-3">Recorded entries</h3>
          <div className="divide-y divide-[var(--border-color)] max-h-60 overflow-y-auto">
            {[...sorted].reverse().map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                <div className="font-mono-num">
                  <strong className="text-[var(--text-primary)]">{m.date}</strong>
                  <span className="text-[var(--text-muted)] ml-2">
                    {[
                      m.waistCm ? `Waist ${m.waistCm}cm` : null,
                      m.chestCm ? `Chest ${m.chestCm}cm` : null,
                      m.armCm ? `Arm ${m.armCm}cm` : null,
                      m.thighCm ? `Thigh ${m.thighCm}cm` : null,
                      m.hipCm ? `Hip ${m.hipCm}cm` : null,
                      m.neckCm ? `Neck ${m.neckCm}cm` : null,
                      m.bodyFatPercent ? `BF ${m.bodyFatPercent}%` : null,
                      m.customLabel && m.customValueCm ? `${m.customLabel} ${m.customValueCm}cm` : null,
                    ].filter(Boolean).join(' · ')}
                  </span>
                </div>
                <button
                  onClick={() => m.id && db.bodyMeasurements.delete(m.id)}
                  aria-label="Delete measurement"
                  className="p-1.5 text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
