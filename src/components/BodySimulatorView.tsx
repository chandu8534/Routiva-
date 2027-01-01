import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Calendar,
  Info,
  Percent,
  Ruler,
  Save,
  Scale,
  Sparkles,
} from 'lucide-react';
import { FieldInput, FormCard, FormField, SubmitButton } from './ui/FormKit';
import {
  type BodyMeasurementLog,
  type UserProfile,
  type WeightLog,
} from '../types/health';
import {
  buildBodyTimeline,
  computeBodyMorph,
  resolveBodyModel,
  type BodyMetricsInput,
  type BodySnapshot,
} from '../lib/bodyModel';
import { db } from '../db/database';
import { formatShortDate, getTodayISO, round1 } from '../lib/utils';
import {
  HEALTH_CORE_THEMES,
  HealthCore3D,
  type HealthCoreTheme,
} from './ui/HealthCore3D';

interface BodySimulatorViewProps {
  profile: UserProfile;
  weightLogs: WeightLog[];
  measurements: BodyMeasurementLog[];
  onFeedback: (msg: string) => void;
}

type CompareSlot = 'starting' | 'previous' | 'current' | 'target';
type TimelineGranularity = 'daily' | 'weekly' | 'monthly';

function getWeekKey(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00');
  const temp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function parseOptionalNum(val: string): number | undefined {
  if (!val.trim()) return undefined;
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? round1(n) : undefined;
}

const SLOT_LABELS: Record<CompareSlot, string> = {
  starting: 'Starting',
  previous: 'Previous',
  current: 'Current',
  target: 'Target',
};

export const BodySimulatorView: React.FC<BodySimulatorViewProps> = ({
  profile,
  weightLogs,
  measurements,
  onFeedback,
}) => {
  const bodyModel = useMemo(() => resolveBodyModel(profile), [profile]);
  const [coreTheme, setCoreTheme] = useState<HealthCoreTheme>('wellness');
  const [activeSlot, setActiveSlot] = useState<CompareSlot>('current');
  const [granularity, setGranularity] = useState<TimelineGranularity>('daily');
  const [timelineIdx, setTimelineIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const bodyData = useMemo(
    () => buildBodyTimeline(profile, weightLogs, measurements, bodyModel),
    [profile, weightLogs, measurements, bodyModel]
  );

  const filteredTimeline = useMemo(() => {
    const raw = bodyData.timeline;
    if (granularity === 'daily' || raw.length <= 1) return raw;
    const buckets = new Map<string, BodySnapshot>();
    for (const snap of raw) {
      const key = granularity === 'weekly' ? getWeekKey(snap.date) : snap.date.slice(0, 7);
      buckets.set(key, {
        ...snap,
        label:
          granularity === 'weekly'
            ? `Week ${key.slice(6)} · ${formatShortDate(snap.date)}`
            : snap.date.slice(0, 7),
      });
    }
    return Array.from(buckets.values());
  }, [bodyData.timeline, granularity]);

  const [formDate, setFormDate] = useState(getTodayISO());
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [weightKg, setWeightKg] = useState(String(bodyData.current.metrics.weightKg));
  const [targetWeightKg, setTargetWeightKg] = useState(String(profile.targetWeightKg));
  const [bodyFat, setBodyFat] = useState(
    bodyData.current.metrics.bodyFatPercent !== undefined
      ? String(bodyData.current.metrics.bodyFatPercent)
      : ''
  );
  const [waistCm, setWaistCm] = useState(
    bodyData.current.metrics.waistCm !== undefined ? String(bodyData.current.metrics.waistCm) : ''
  );
  const [chestCm, setChestCm] = useState(
    bodyData.current.metrics.chestCm !== undefined ? String(bodyData.current.metrics.chestCm) : ''
  );
  const [hipCm, setHipCm] = useState(
    bodyData.current.metrics.hipCm !== undefined ? String(bodyData.current.metrics.hipCm) : ''
  );
  const [armCm, setArmCm] = useState(
    bodyData.current.metrics.armCm !== undefined ? String(bodyData.current.metrics.armCm) : ''
  );
  const [thighCm, setThighCm] = useState(
    bodyData.current.metrics.thighCm !== undefined ? String(bodyData.current.metrics.thighCm) : ''
  );
  const [neckCm, setNeckCm] = useState(
    bodyData.current.metrics.neckCm !== undefined ? String(bodyData.current.metrics.neckCm) : ''
  );

  const liveMetrics: BodyMetricsInput = useMemo(
    () => ({
      model: bodyModel,
      heightCm: Math.max(120, Math.min(225, Number(heightCm) || profile.heightCm)),
      weightKg: Math.max(30, Math.min(240, Number(weightKg) || profile.currentWeightKg)),
      bodyFatPercent: parseOptionalNum(bodyFat),
      waistCm: parseOptionalNum(waistCm),
      chestCm: parseOptionalNum(chestCm),
      hipCm: parseOptionalNum(hipCm),
      armCm: parseOptionalNum(armCm),
      thighCm: parseOptionalNum(thighCm),
      neckCm: parseOptionalNum(neckCm),
    }),
    [bodyModel, heightCm, weightKg, bodyFat, waistCm, chestCm, hipCm, armCm, thighCm, neckCm, profile.heightCm, profile.currentWeightKg]
  );

  const liveMorph = useMemo(() => computeBodyMorph(liveMetrics), [liveMetrics]);

  const effectiveTimelineIdx =
    timelineIdx !== null && timelineIdx >= 0 && timelineIdx < filteredTimeline.length
      ? timelineIdx
      : filteredTimeline.length - 1;

  const activeSnapshot = useMemo<BodySnapshot>(() => {
    if (timelineIdx !== null && filteredTimeline[effectiveTimelineIdx]) {
      return filteredTimeline[effectiveTimelineIdx];
    }
    switch (activeSlot) {
      case 'starting':
        return bodyData.starting;
      case 'previous':
        return bodyData.previous;
      case 'target':
        return bodyData.target;
      case 'current':
      default:
        return bodyData.current;
    }
  }, [timelineIdx, filteredTimeline, effectiveTimelineIdx, activeSlot, bodyData]);

  // Compute progress score 0..100 driving the 3D Wellness Core hue & glow
  const progressScore = useMemo(() => {
    const startW = bodyData.starting.metrics.weightKg;
    const curW = activeSnapshot.metrics.weightKg;
    const tgtW = profile.targetWeightKg;
    const totalNeeded = Math.abs(startW - tgtW);
    if (totalNeeded < 0.2) return 82;
    const done = Math.abs(startW - curW);
    return Math.max(25, Math.min(100, Math.round(45 + (done / totalNeeded) * 55)));
  }, [bodyData.starting.metrics.weightKg, activeSnapshot.metrics.weightKg, profile.targetWeightKg]);

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const h = Math.max(120, Math.min(225, round1(Number(heightCm) || profile.heightCm)));
      const w = Math.max(30, Math.min(240, round1(Number(weightKg) || profile.currentWeightKg)));
      const tw = Math.max(30, Math.min(240, round1(Number(targetWeightKg) || profile.targetWeightKg)));

      await db.userProfiles.put({
        ...profile,
        heightCm: h,
        currentWeightKg: w,
        targetWeightKg: tw,
        updatedAt: now,
      });

      await db.weightLogs.add({
        date: formDate,
        weightKg: w,
        bodyFatPercent: parseOptionalNum(bodyFat),
        notes: 'Saved from 3D Wellness Hub',
        timestamp: now,
      });

      const meas: BodyMeasurementLog = {
        date: formDate,
        waistCm: parseOptionalNum(waistCm),
        chestCm: parseOptionalNum(chestCm),
        hipCm: parseOptionalNum(hipCm),
        armCm: parseOptionalNum(armCm),
        thighCm: parseOptionalNum(thighCm),
        neckCm: parseOptionalNum(neckCm),
        bodyFatPercent: parseOptionalNum(bodyFat),
        timestamp: now,
      };
      if (
        meas.waistCm !== undefined ||
        meas.chestCm !== undefined ||
        meas.hipCm !== undefined ||
        meas.armCm !== undefined ||
        meas.thighCm !== undefined ||
        meas.neckCm !== undefined ||
        meas.bodyFatPercent !== undefined
      ) {
        await db.bodyMeasurements.add(meas);
      }

      setTimelineIdx(null);
      setActiveSlot('current');
      onFeedback('Progress snapshot saved to timeline');
    } finally {
      setSaving(false);
    }
  };

  const chartData = useMemo(
    () =>
      filteredTimeline.map((s) => ({
        date: formatShortDate(s.date),
        weight: s.metrics.weightKg,
        waist: s.metrics.waistCm ?? null,
        bodyFat: s.morph.estimatedBodyFat,
      })),
    [filteredTimeline]
  );

  const totalWeightChange = round1(bodyData.current.metrics.weightKg - bodyData.starting.metrics.weightKg);
  const remainingToTarget = round1(profile.targetWeightKg - bodyData.current.metrics.weightKg);
  const durationLabel =
    bodyData.durationDays >= 14
      ? `${Math.floor(bodyData.durationDays / 7)} wk ${bodyData.durationDays % 7}d`
      : `${bodyData.durationDays} ${bodyData.durationDays === 1 ? 'day' : 'days'}`;

  const statsDelta = [
    { label: 'Starting', value: `${bodyData.starting.metrics.weightKg} kg`, accent: 'text-emerald-200' },
    { label: 'Current', value: `${bodyData.current.metrics.weightKg} kg`, accent: 'text-amber-300' },
    { label: 'Target', value: `${profile.targetWeightKg} kg`, accent: 'text-pink-300' },
    {
      label: 'Change',
      value: `${totalWeightChange > 0 ? '+' : ''}${totalWeightChange} kg`,
      accent: 'text-cyan-300',
    },
    {
      label: 'To Goal',
      value: `${Math.abs(remainingToTarget)} kg`,
      accent: 'text-yellow-300',
    },
    { label: 'Duration', value: durationLabel, accent: 'text-violet-300' },
  ];

  return (
    <div className="space-y-5 min-w-0">
      {/* 3D Wellness Hub Header Card */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-emerald-950 border border-emerald-500/25 p-4 sm:p-5 lg:p-6 text-white shadow-2xl overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-wider uppercase">
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Sparkles className="w-3.5 h-3.5" />
                Interactive 3D Wellness Core
              </span>
              <span className="text-white/30">·</span>
              <span className="text-amber-300">
                {activeSnapshot.morph.dataCompleteness}% Measurements Recorded
              </span>
            </div>
            <h2 className="text-xl lg:text-2xl font-bold tracking-tight">
              Your progress, powered by 3D color energy
            </h2>
            <p className="text-xs text-emerald-100/75 max-w-2xl">
              Drag to spin the 3D core, switch between section color themes, and log new weight or body measurements to track your journey over time.
            </p>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mt-5 pt-4 border-t border-white/10">
          {statsDelta.map((s) => (
            <div
              key={s.label}
              className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 min-w-0"
            >
              <div className="text-[10px] uppercase tracking-wider text-emerald-100/60">{s.label}</div>
              <div className={`font-mono-num text-sm sm:text-base font-bold mt-0.5 truncate ${s.accent}`}>
                {s.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main 3D Core Stage + Right Measurements Form */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start min-w-0">
        <div className="xl:col-span-8 space-y-4 min-w-0">
          {/* Very First 3D HealthCore3D Showcase Stage */}
          <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-emerald-500/25 shadow-2xl overflow-hidden flex flex-col min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-950/90 border-b border-white/10 text-white">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold text-amber-300 truncate">{activeSnapshot.label}</span>
                <span className="text-[11px] font-mono-num text-emerald-200/70">{activeSnapshot.date}</span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                {(['starting', 'previous', 'current', 'target'] as CompareSlot[]).map((slot) => {
                  const active = timelineIdx === null && activeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setTimelineIdx(null);
                        setActiveSlot(slot);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-white/5 text-emerald-100/75 hover:text-white border border-white/10'
                      }`}
                    >
                      {SLOT_LABELS[slot]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Responsive 3D Canvas Box (scales smoothly across phone / tablet / desktop) */}
            <div className="relative w-full h-64 sm:h-80 md:h-96 min-w-0 overflow-hidden">
              <HealthCore3D
                theme={coreTheme}
                score={progressScore}
                interactiveDrag
              />
              <div className="pointer-events-none absolute top-3 left-3 text-[11px] font-mono-num text-emerald-50/90 bg-slate-950/85 border border-white/15 rounded-xl px-3 py-2 space-y-0.5">
                <div>
                  <span className="text-emerald-400/80">WT </span>
                  <strong className="text-amber-300">{activeSnapshot.metrics.weightKg} kg</strong>
                  <span className="text-white/30 mx-1.5">|</span>
                  <span className="text-emerald-400/80">HT </span>
                  <strong>{activeSnapshot.metrics.heightCm} cm</strong>
                </div>
                <div>
                  <span className="text-emerald-400/80">SCORE </span>
                  <strong className="text-cyan-300">{progressScore}</strong>
                  {activeSnapshot.metrics.waistCm && (
                    <>
                      <span className="text-white/30 mx-1.5">|</span>
                      <span className="text-emerald-400/80">W </span>
                      <strong>{activeSnapshot.metrics.waistCm} cm</strong>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Theme Selector Strip */}
            <div className="px-4 py-3 bg-slate-950/90 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {HEALTH_CORE_THEMES.map((item) => {
                  const selected = coreTheme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCoreTheme(item.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        selected
                          ? 'bg-white/15 text-white ring-1 ring-white/40'
                          : 'bg-white/5 text-white/65 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.swatch }}
                      />
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <span className="hidden sm:inline text-[11px] text-emerald-200/70">
                Drag to rotate · Double-tap to reset
              </span>
            </div>
          </div>

          {/* Transformation Timeline Scrubber & Chart */}
          <div className="rounded-2xl bg-gradient-to-br from-slate-950 to-emerald-950/90 border border-emerald-500/25 p-4 text-white shadow-lg space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-amber-300">Progress Timeline</h3>
                <p className="text-[11px] text-emerald-100/70">
                  Scrub across your saved snapshots to see your energy score &amp; trend evolve.
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-black/35 border border-emerald-500/25 p-0.5">
                {(['daily', 'weekly', 'monthly'] as TimelineGranularity[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGranularity(g);
                      setTimelineIdx(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                      granularity === g ? 'bg-emerald-500 text-slate-950' : 'text-emerald-100/70 hover:text-white'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {filteredTimeline.length <= 1 ? (
              <p className="text-xs text-emerald-100/75 py-2">
                Save another weight or measurement entry on a new date to scrub your progress over time.
              </p>
            ) : (
              <div className="space-y-2">
                <input
                  type="range"
                  min={0}
                  max={filteredTimeline.length - 1}
                  value={effectiveTimelineIdx}
                  onChange={(e) => setTimelineIdx(Number(e.target.value))}
                  aria-label="Scrub progress timeline"
                  className="w-full accent-emerald-400 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-mono-num text-emerald-200/80 gap-2">
                  <span>{filteredTimeline[0].date}</span>
                  <span className="text-amber-300 font-semibold truncate">
                    {filteredTimeline[effectiveTimelineIdx]?.label} · {filteredTimeline[effectiveTimelineIdx]?.metrics.weightKg} kg
                  </span>
                  <span>{filteredTimeline[filteredTimeline.length - 1].date}</span>
                </div>
              </div>
            )}

            {chartData.length >= 2 && (
              <div className="h-44 w-full min-w-0 pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.16)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#a7f3d0' }} axisLine={false} tickLine={false} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#a7f3d0' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: 'rgba(16,185,129,0.45)',
                        borderRadius: 12,
                        fontSize: 12,
                        color: '#ecfdf5',
                      }}
                    />
                    <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#facc15" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line connectNulls type="monotone" dataKey="waist" name="Waist (cm)" stroke="#ec4899" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="bodyFat" name="Est. Body Fat (%)" stroke="#34d399" strokeWidth={2} dot={{ r: 2.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Measurement Logging Form */}
        <div className="xl:col-span-4 space-y-4 min-w-0">
          <FormCard
            tone="teal"
            icon={<Ruler className="w-5 h-5" />}
            title="Update Measurements"
            description="Record your latest stats to update your 3D progress score and timeline."
          >
            <form onSubmit={handleSaveSnapshot} className="space-y-4">
              <FormField htmlFor="sim-date" label="Snapshot Date" required>
                <FieldInput
                  id="sim-date"
                  type="date"
                  leftIcon={<Calendar className="w-4 h-4" />}
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField htmlFor="sim-height" label="Height">
                  <FieldInput id="sim-height" type="number" inputMode="decimal" step="0.5" min={120} max={225} unit="cm" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-weight" label="Current Weight">
                  <FieldInput id="sim-weight" type="number" inputMode="decimal" step="0.1" min={30} max={240} leftIcon={<Scale className="w-3.5 h-3.5" />} unit="kg" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-target" label="Target Weight">
                  <FieldInput id="sim-target" type="number" inputMode="decimal" step="0.1" min={30} max={240} unit="kg" value={targetWeightKg} onChange={(e) => setTargetWeightKg(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-bf" label="Body Fat" optional>
                  <FieldInput id="sim-bf" type="number" inputMode="decimal" step="0.1" min={5} max={58} leftIcon={<Percent className="w-3.5 h-3.5" />} unit="%" placeholder={`Est. ${liveMorph.estimatedBodyFat}`} value={bodyFat} onChange={(e) => setBodyFat(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-waist" label="Waist">
                  <FieldInput id="sim-waist" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="82" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-chest" label="Chest">
                  <FieldInput id="sim-chest" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="96" value={chestCm} onChange={(e) => setChestCm(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-hip" label="Hip">
                  <FieldInput id="sim-hip" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="96" value={hipCm} onChange={(e) => setHipCm(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-arm" label="Arm">
                  <FieldInput id="sim-arm" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="31" value={armCm} onChange={(e) => setArmCm(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-thigh" label="Thigh">
                  <FieldInput id="sim-thigh" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="54" value={thighCm} onChange={(e) => setThighCm(e.target.value)} />
                </FormField>
                <FormField htmlFor="sim-neck" label="Neck" optional>
                  <FieldInput id="sim-neck" type="number" inputMode="decimal" step="0.1" unit="cm" placeholder="37" value={neckCm} onChange={(e) => setNeckCm(e.target.value)} />
                </FormField>
              </div>

              <SubmitButton
                className="w-full"
                loading={saving}
                loadingLabel="Saving Snapshot…"
                icon={<Save className="w-4 h-4" />}
              >
                Save Snapshot
              </SubmitButton>
            </form>
          </FormCard>

          <div className="rounded-2xl bg-slate-950/90 border border-emerald-500/25 p-4 text-emerald-100/85 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Info className="w-4 h-4 shrink-0" />
              <span>Local-first progress tracking</span>
            </div>
            <p className="text-[11px] leading-relaxed text-emerald-100/75">
              All weight and measurement snapshots are stored privately on your device. Estimates like body fat percentage are informational guides, not medical assessments.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
