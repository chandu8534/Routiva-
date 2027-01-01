import {
  type BodyMeasurementLog,
  type BodyModelType,
  type UserProfile,
  type WeightLog,
} from '../types/health';
export type { BodyModelType };
import { daysBetweenISO, round1 } from './utils';

export interface BodyMetricsInput {
  model: BodyModelType;
  heightCm: number;
  weightKg: number;
  bodyFatPercent?: number;
  waistCm?: number;
  chestCm?: number;
  hipCm?: number;
  armCm?: number;
  thighCm?: number;
  neckCm?: number;
}

export interface BodyMorphFactors {
  model: BodyModelType;
  heightScale: number;        // overall height relative to reference
  shoulderScale: number;      // shoulder breadth
  chestScaleX: number;        // ribcage/pec width
  chestScaleZ: number;        // ribcage/pec/bust depth
  waistScaleX: number;        // waist side width
  waistScaleZ: number;        // abdomen front/back depth
  bellyProtrusion: number;    // 0..1 forward lower abdomen roundness
  hipScaleX: number;          // hip width
  hipScaleZ: number;          // glute/pelvis depth
  neckScale: number;          // neck radius multiplier
  armScale: number;           // upper arm thickness multiplier
  forearmScale: number;       // forearm taper multiplier
  thighScale: number;         // thigh thickness multiplier
  calfScale: number;          // calf fullness multiplier
  fatSoftness: number;        // 0 (lean/athletic) .. 1 (fuller)
  headScale: number;          // kept proportionally steady
  estimatedBodyFat: number;   // display estimate
  isBodyFatEstimated: boolean;
  isApproximate: boolean;
  missingFields: string[];
  dataCompleteness: number;   // 0..100
}

export interface BodySnapshot {
  id: string;
  label: string;
  date: string;
  metrics: BodyMetricsInput;
  morph: BodyMorphFactors;
  isTarget?: boolean;
  isApproximate: boolean;
}

export const SKIN_TONES: Array<{ id: string; label: string; hex: string; sheen: string }> = [
  { id: 'porcelain', label: 'Warm Fair', hex: '#eac3a6', sheen: '#ffe2cc' },
  { id: 'golden', label: 'Light Olive', hex: '#d8a682', sheen: '#f5cfa8' },
  { id: 'medium', label: 'Warm Wheat', hex: '#c58f69', sheen: '#e5b892' },
  { id: 'caramel', label: 'Golden Brown', hex: '#a46e4c', sheen: '#cf9670' },
  { id: 'espresso', label: 'Deep Espresso', hex: '#6f452d', sheen: '#9b6748' },
];

export function resolveBodyModel(profile: Pick<UserProfile, 'bodyModel' | 'gender'>): BodyModelType {
  if (profile.bodyModel === 'male' || profile.bodyModel === 'female') {
    return profile.bodyModel;
  }
  return profile.gender === 'female' ? 'female' : 'male';
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Reference baseline anthropometric measurements (cm) for neutral morph = 1.0 */
export function getReferenceDimensions(model: BodyModelType) {
  if (model === 'female') {
    return {
      heightCm: 162,
      weightKg: 60,
      bodyFat: 25,
      chestCm: 88,
      waistCm: 72,
      hipCm: 96,
      armCm: 26.5,
      thighCm: 54,
      neckCm: 32.5,
    };
  }
  return {
    heightCm: 174,
    weightKg: 74,
    bodyFat: 18,
    chestCm: 96,
    waistCm: 83,
    hipCm: 95,
    armCm: 32,
    thighCm: 55,
    neckCm: 38,
  };
}

/**
 * U.S. Navy body-fat approximation (used only when user supplies neck + waist [+ hip for female]).
 * Always marked as an estimate, never a clinical measurement.
 */
export function estimateNavyBodyFat(input: BodyMetricsInput): number | null {
  const { model, heightCm, waistCm, neckCm, hipCm } = input;
  if (!waistCm || !neckCm || heightCm < 100) return null;
  if (model === 'male') {
    if (waistCm <= neckCm + 2) return null;
    const bf = 86.01 * Math.log10(waistCm - neckCm) - 70.041 * Math.log10(heightCm) + 36.76;
    return Number.isFinite(bf) ? round1(clamp(bf, 6, 52)) : null;
  }
  if (!hipCm || waistCm + hipCm <= neckCm + 2) return null;
  const bf = 163.205 * Math.log10(waistCm + hipCm - neckCm) - 97.684 * Math.log10(heightCm) - 78.387;
  return Number.isFinite(bf) ? round1(clamp(bf, 12, 58)) : null;
}

/**
 * Converts real user profile + body measurements into anatomical 3D morph factors.
 * Never scales the whole body from weight alone when measurements are supplied!
 */
export function computeBodyMorph(input: BodyMetricsInput): BodyMorphFactors {
  const ref = getReferenceDimensions(input.model);
  const heightCm = clamp(input.heightCm || ref.heightCm, 120, 225);
  const weightKg = clamp(input.weightKg || ref.weightKg, 30, 240);
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);

  // Track which fields are truly supplied vs approximated
  const missingFields: string[] = [];
  if (!input.bodyFatPercent) missingFields.push('Body fat %');
  if (!input.waistCm) missingFields.push('Waist');
  if (!input.chestCm) missingFields.push('Chest');
  if (!input.hipCm) missingFields.push('Hip');
  if (!input.armCm) missingFields.push('Arm');
  if (!input.thighCm) missingFields.push('Thigh');
  if (!input.neckCm) missingFields.push('Neck');

  const trackedCount = 7 - missingFields.length;
  const dataCompleteness = Math.round((trackedCount / 7) * 100);

  // Approximate body fat fallback when user did not enter one
  const navyBf = estimateNavyBodyFat(input);
  const bmiApproxBf =
    input.model === 'female'
      ? clamp(1.2 * bmi + 0.23 * 28 - 5.4, 14, 52)
      : clamp(1.2 * bmi + 0.23 * 28 - 16.2, 8, 48);

  const estimatedBodyFat = input.bodyFatPercent
    ? round1(clamp(input.bodyFatPercent, 5, 58))
    : navyBf ?? round1(bmiApproxBf);
  const isBodyFatEstimated = !input.bodyFatPercent;

  // Height scaling (kept natural, balanced with reference height)
  const heightScale = clamp(heightCm / ref.heightCm, 0.78, 1.24);

  // Residual soft mass index derived from BMI relative to reference BMI (never unrealistic!)
  const refBmi = ref.weightKg / Math.pow(ref.heightCm / 100, 2);
  const bmiRatio = clamp(bmi / refBmi, 0.72, 1.75);
  // Area-to-radius uses sqrt so volume feels anatomically plausible
  const baseMassRadius = clamp(Math.pow(bmiRatio, 0.42), 0.82, 1.38);

  // Fat softness 0 (lean) .. 1 (fuller)
  const fatRangeLow = input.model === 'female' ? 16 : 9;
  const fatRangeHigh = input.model === 'female' ? 40 : 34;
  const fatSoftness = clamp((estimatedBodyFat - fatRangeLow) / (fatRangeHigh - fatRangeLow), 0, 1);

  // Individual measurement ratios (height-adjusted reference so tall/short people stay proportional)
  const hAdj = Math.pow(heightScale, 0.35);
  const refChest = ref.chestCm * hAdj;
  const refWaist = ref.waistCm * hAdj;
  const refHip = ref.hipCm * hAdj;
  const refArm = ref.armCm * hAdj;
  const refThigh = ref.thighCm * hAdj;
  const refNeck = ref.neckCm * hAdj;

  // Chest
  const chestRatio = input.chestCm
    ? clamp(input.chestCm / refChest, 0.76, 1.48)
    : clamp(baseMassRadius * (0.96 + (1 - fatSoftness) * 0.05), 0.82, 1.32);

  // Waist (strongest visual anchor for abdomen)
  const waistRatio = input.waistCm
    ? clamp(input.waistCm / refWaist, 0.72, 1.62)
    : clamp(baseMassRadius * (0.88 + fatSoftness * 0.34), 0.8, 1.48);

  // Hip
  const hipRatio = input.hipCm
    ? clamp(input.hipCm / refHip, 0.78, 1.52)
    : clamp(baseMassRadius * (0.93 + fatSoftness * 0.14), 0.84, 1.38);

  // Arms
  const armRatio = input.armCm
    ? clamp(input.armCm / refArm, 0.74, 1.55)
    : clamp(baseMassRadius * (0.95 + (1 - fatSoftness) * 0.04), 0.8, 1.35);

  // Thighs
  const thighRatio = input.thighCm
    ? clamp(input.thighCm / refThigh, 0.76, 1.52)
    : clamp(baseMassRadius * (0.94 + fatSoftness * 0.12), 0.82, 1.38);

  // Neck
  const neckRatio = input.neckCm
    ? clamp(input.neckCm / refNeck, 0.82, 1.36)
    : clamp(0.92 + baseMassRadius * 0.08 + fatSoftness * 0.06, 0.88, 1.24);

  // Convert circumference ratios into elliptical X (width) & Z (depth) scaling
  const bellyProtrusion = clamp((waistRatio - 0.88) * 1.15 + fatSoftness * 0.42, 0, 1.25);

  const shoulderScale = clamp(
    0.58 * chestRatio + 0.42 * (input.model === 'male' ? 1.02 + (1 - fatSoftness) * 0.04 : 0.98),
    0.84,
    1.3
  );

  return {
    model: input.model,
    heightScale,
    shoulderScale,
    chestScaleX: clamp(0.84 * chestRatio + 0.16 * shoulderScale, 0.8, 1.38),
    chestScaleZ: clamp(0.92 * chestRatio + 0.08 * (1 + fatSoftness * 0.15), 0.78, 1.44),
    waistScaleX: clamp(0.76 * waistRatio + 0.24 * baseMassRadius, 0.76, 1.5),
    waistScaleZ: clamp(0.88 * waistRatio + 0.12 * (1 + bellyProtrusion * 0.25), 0.74, 1.58),
    bellyProtrusion,
    hipScaleX: clamp(0.88 * hipRatio + 0.12 * baseMassRadius, 0.8, 1.44),
    hipScaleZ: clamp(0.9 * hipRatio + 0.1 * (1 + fatSoftness * 0.14), 0.8, 1.48),
    neckScale: neckRatio,
    armScale: armRatio,
    forearmScale: clamp(0.72 + armRatio * 0.28, 0.8, 1.34),
    thighScale: thighRatio,
    calfScale: clamp(0.65 + thighRatio * 0.35, 0.8, 1.34),
    fatSoftness,
    headScale: clamp(0.98 + (heightScale - 1) * 0.18, 0.92, 1.08),
    estimatedBodyFat,
    isBodyFatEstimated,
    isApproximate: missingFields.length >= 2,
    missingFields,
    dataCompleteness,
  };
}

export function lerpMorphFactors(from: BodyMorphFactors, to: BodyMorphFactors, t: number): BodyMorphFactors {
  const k = clamp(t, 0, 1);
  const lerp = (a: number, b: number) => a + (b - a) * k;
  return {
    ...to,
    heightScale: lerp(from.heightScale, to.heightScale),
    shoulderScale: lerp(from.shoulderScale, to.shoulderScale),
    chestScaleX: lerp(from.chestScaleX, to.chestScaleX),
    chestScaleZ: lerp(from.chestScaleZ, to.chestScaleZ),
    waistScaleX: lerp(from.waistScaleX, to.waistScaleX),
    waistScaleZ: lerp(from.waistScaleZ, to.waistScaleZ),
    bellyProtrusion: lerp(from.bellyProtrusion, to.bellyProtrusion),
    hipScaleX: lerp(from.hipScaleX, to.hipScaleX),
    hipScaleZ: lerp(from.hipScaleZ, to.hipScaleZ),
    neckScale: lerp(from.neckScale, to.neckScale),
    armScale: lerp(from.armScale, to.armScale),
    forearmScale: lerp(from.forearmScale, to.forearmScale),
    thighScale: lerp(from.thighScale, to.thighScale),
    calfScale: lerp(from.calfScale, to.calfScale),
    fatSoftness: lerp(from.fatSoftness, to.fatSoftness),
    headScale: lerp(from.headScale, to.headScale),
    estimatedBodyFat: round1(lerp(from.estimatedBodyFat, to.estimatedBodyFat)),
  };
}

/**
 * Merges real dated weight logs & body measurements into a chronological timeline of 3D body snapshots,
 * plus dedicated Starting, Previous, Current, and Target comparison states.
 */
export function buildBodyTimeline(
  profile: UserProfile,
  weightLogs: WeightLog[],
  measurements: BodyMeasurementLog[],
  overrideModel?: BodyModelType
): {
  timeline: BodySnapshot[];
  starting: BodySnapshot;
  previous: BodySnapshot;
  current: BodySnapshot;
  target: BodySnapshot;
  durationDays: number;
} {
  const model = overrideModel ?? resolveBodyModel(profile);
  const sortedW = [...weightLogs].sort((a, b) => a.date.localeCompare(b.date) || a.timestamp.localeCompare(b.timestamp));
  const sortedM = [...measurements].sort((a, b) => a.date.localeCompare(b.date) || a.timestamp.localeCompare(b.timestamp));

  const allDatesSet = new Set<string>();
  sortedW.forEach((w) => allDatesSet.add(w.date));
  sortedM.forEach((m) => allDatesSet.add(m.date));
  const sortedDates = Array.from(allDatesSet).sort();

  const today = new Date().toISOString().slice(0, 10);
  if (sortedDates.length === 0) {
    const baseMetrics: BodyMetricsInput = {
      model,
      heightCm: profile.heightCm,
      weightKg: profile.currentWeightKg,
    };
    const baseMorph = computeBodyMorph(baseMetrics);
    const snap: BodySnapshot = {
      id: 'snap-current',
      label: 'Current',
      date: today,
      metrics: baseMetrics,
      morph: baseMorph,
      isApproximate: baseMorph.isApproximate,
    };
    const targetSnap = createTargetSnapshot(profile, baseMetrics, model, today);
    return {
      timeline: [snap],
      starting: { ...snap, id: 'snap-start', label: 'Starting' },
      previous: { ...snap, id: 'snap-prev', label: 'Previous' },
      current: snap,
      target: targetSnap,
      durationDays: 0,
    };
  }

  // Walk dates chronologically, carrying forward the last known measurement/weight (standard body log tracking)
  let lastWeight = profile.startingWeightKg || profile.currentWeightKg;
  let lastBf: number | undefined;
  let lastWaist: number | undefined;
  let lastChest: number | undefined;
  let lastHip: number | undefined;
  let lastArm: number | undefined;
  let lastThigh: number | undefined;
  let lastNeck: number | undefined;

  const timeline: BodySnapshot[] = sortedDates.map((d, idx) => {
    const dayWs = sortedW.filter((w) => w.date === d);
    const dayMs = sortedM.filter((m) => m.date === d);
    if (dayWs.length) {
      const latestW = dayWs[dayWs.length - 1];
      lastWeight = latestW.weightKg;
      if (latestW.bodyFatPercent !== undefined) lastBf = latestW.bodyFatPercent;
    }
    if (dayMs.length) {
      for (const m of dayMs) {
        if (m.waistCm !== undefined) lastWaist = m.waistCm;
        if (m.chestCm !== undefined) lastChest = m.chestCm;
        if (m.hipCm !== undefined) lastHip = m.hipCm;
        if (m.armCm !== undefined) lastArm = m.armCm;
        if (m.thighCm !== undefined) lastThigh = m.thighCm;
        if (m.neckCm !== undefined) lastNeck = m.neckCm;
        if (m.bodyFatPercent !== undefined) lastBf = m.bodyFatPercent;
      }
    }

    const metrics: BodyMetricsInput = {
      model,
      heightCm: profile.heightCm,
      weightKg: lastWeight,
      bodyFatPercent: lastBf,
      waistCm: lastWaist,
      chestCm: lastChest,
      hipCm: lastHip,
      armCm: lastArm,
      thighCm: lastThigh,
      neckCm: lastNeck,
    };
    const morph = computeBodyMorph(metrics);
    return {
      id: `snap-${d}-${idx}`,
      label: d,
      date: d,
      metrics,
      morph,
      isApproximate: morph.isApproximate,
    };
  });

  const startingRaw = timeline[0];
  const currentRaw = timeline[timeline.length - 1];
  const previousRaw = timeline.length >= 2 ? timeline[timeline.length - 2] : startingRaw;

  const starting: BodySnapshot = { ...startingRaw, label: 'Starting Body' };
  const previous: BodySnapshot = { ...previousRaw, label: 'Previous Body' };
  const current: BodySnapshot = { ...currentRaw, label: 'Current Body' };
  const target = createTargetSnapshot(profile, currentRaw.metrics, model, currentRaw.date);
  const durationDays = Math.max(0, daysBetweenISO(starting.date, current.date));

  return { timeline, starting, previous, current, target, durationDays };
}

function createTargetSnapshot(
  profile: UserProfile,
  currentMetrics: BodyMetricsInput,
  model: BodyModelType,
  currentDate: string
): BodySnapshot {
  const curW = Math.max(30, currentMetrics.weightKg || profile.currentWeightKg);
  const tgtW = Math.max(30, profile.targetWeightKg || curW);
  const deltaRatio = clamp(tgtW / curW, 0.72, 1.38);
  const isLoss = tgtW < curW;
  const isGain = tgtW > curW;

  // Apply anatomically realistic regional changes (never extreme/unrealistic morphs!)
  const waistFactor = isLoss ? Math.pow(deltaRatio, 0.72) : isGain ? Math.pow(deltaRatio, 0.36) : 1;
  const hipFactor = isLoss ? Math.pow(deltaRatio, 0.45) : isGain ? Math.pow(deltaRatio, 0.42) : 1;
  const chestFactor = isLoss ? Math.pow(deltaRatio, 0.3) : isGain ? Math.pow(deltaRatio, 0.52) : 1;
  const limbFactor = isLoss ? Math.pow(deltaRatio, 0.25) : isGain ? Math.pow(deltaRatio, 0.55) : 1;

  const curBf = currentMetrics.bodyFatPercent ?? computeBodyMorph(currentMetrics).estimatedBodyFat;
  const targetBf = isLoss
    ? round1(clamp(curBf - (curW - tgtW) * 0.55, model === 'female' ? 16 : 10, 48))
    : isGain
      ? round1(clamp(curBf + (tgtW - curW) * 0.22, model === 'female' ? 18 : 11, 40))
      : curBf;

  const metrics: BodyMetricsInput = {
    model,
    heightCm: profile.heightCm,
    weightKg: tgtW,
    bodyFatPercent: targetBf,
    waistCm: currentMetrics.waistCm ? round1(currentMetrics.waistCm * waistFactor) : undefined,
    chestCm: currentMetrics.chestCm ? round1(currentMetrics.chestCm * chestFactor) : undefined,
    hipCm: currentMetrics.hipCm ? round1(currentMetrics.hipCm * hipFactor) : undefined,
    armCm: currentMetrics.armCm ? round1(currentMetrics.armCm * limbFactor) : undefined,
    thighCm: currentMetrics.thighCm ? round1(currentMetrics.thighCm * limbFactor) : undefined,
    neckCm: currentMetrics.neckCm ? round1(currentMetrics.neckCm * Math.pow(deltaRatio, 0.16)) : undefined,
  };
  const morph = computeBodyMorph(metrics);

  return {
    id: 'snap-target',
    label: 'Target Body (Est.)',
    date: currentDate,
    metrics,
    morph,
    isTarget: true,
    isApproximate: true,
  };
}
