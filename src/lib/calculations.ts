import {
  type ActivityLevel,
  type ExerciseType,
  type FitnessGoal,
  type FoodItem,
  type Gender,
  type HealthScoreBreakdown,
  type IntensityLevel,
  type Micronutrients,
  type WeightLog,
} from '../types/health';
import { clamp, daysBetweenISO, round0, round1 } from './utils';

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/**
 * BMI = weight (kg) / (height (m))^2
 */
export function calculateBMI(weightKg: number, heightCm: number): number {
  if (heightCm <= 0 || weightKg <= 0) return 0;
  const hM = heightCm / 100;
  return round1(weightKg / (hM * hM));
}

export function getBMICategory(bmi: number): string {
  if (bmi <= 0) return '—';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Healthy range';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export function getHealthyWeightRange(heightCm: number): { minKg: number; maxKg: number } {
  const hM = Math.max(1, heightCm) / 100;
  return {
    minKg: round1(18.5 * hM * hM),
    maxKg: round1(24.9 * hM * hM),
  };
}

/**
 * Mifflin-St Jeor Equation for Basal Metabolic Rate (BMR)
 */
export function calculateBMR(weightKg: number, heightCm: number, age: number, gender: Gender): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (gender === 'male') return round0(base + 5);
  if (gender === 'female') return round0(base - 161);
  return round0(base - 78);
}

/**
 * Total Daily Energy Expenditure (TDEE)
 */
export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return round0(bmr * (ACTIVITY_MULTIPLIERS[activityLevel] || 1.2));
}

/**
 * Safe calorie recommendation with guardrails against extreme deficits or surpluses.
 */
export function calculateSuggestedTargets(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
}) {
  const bmi = calculateBMI(params.weightKg, params.heightCm);
  const bmr = calculateBMR(params.weightKg, params.heightCm, params.age, params.gender);
  const tdee = calculateTDEE(bmr, params.activityLevel);

  const safeFloor = params.gender === 'male' ? 1500 : 1200;
  let calorieTarget = tdee;

  if (params.goal === 'weight_loss') {
    calorieTarget = Math.max(safeFloor, tdee - 450);
  } else if (params.goal === 'weight_gain') {
    calorieTarget = Math.min(tdee + 500, tdee + 350);
  } else if (params.goal === 'muscle_building') {
    calorieTarget = tdee + 250;
  } else {
    calorieTarget = tdee;
  }

  // Ensure never below BMR-safe minimum for extreme safety
  calorieTarget = round0(Math.max(safeFloor, calorieTarget));

  // Macro splits grounded in sports nutrition ranges
  let proteinPerKg = 1.4;
  let fatRatio = 0.27;
  if (params.goal === 'muscle_building') {
    proteinPerKg = 1.8;
    fatRatio = 0.24;
  } else if (params.goal === 'weight_loss') {
    proteinPerKg = 1.6;
    fatRatio = 0.26;
  } else if (params.goal === 'weight_gain') {
    proteinPerKg = 1.5;
    fatRatio = 0.28;
  }

  const proteinGrams = round0(clamp(params.weightKg * proteinPerKg, 50, 220));
  const fatGrams = round0(clamp((calorieTarget * fatRatio) / 9, 35, 130));
  const remainingCalories = Math.max(200, calorieTarget - proteinGrams * 4 - fatGrams * 9);
  const carbsGrams = round0(remainingCalories / 4);
  const fiberGrams = round0(Math.max(25, Math.min(40, (calorieTarget / 1000) * 14)));
  const sugarLimitGrams = round0((calorieTarget * 0.08) / 4);
  const waterMl = round0(clamp(params.weightKg * 35, 2000, 4500));

  return {
    bmi,
    bmr,
    tdee,
    calorieTarget,
    proteinGrams,
    carbsGrams,
    fatGrams,
    fiberGrams,
    sugarLimitGrams,
    waterMl,
    stepGoal: params.activityLevel === 'sedentary' ? 7000 : params.activityLevel === 'light' ? 8500 : 10000,
    weeklyExerciseMinutes: 150,
    safeFloorApplied: calorieTarget === safeFloor && params.goal === 'weight_loss' && tdee - 450 < safeFloor,
  };
}

export function scaleFoodNutrition(food: FoodItem, grams: number) {
  const ratio = Math.max(0, grams) / 100;
  const micro: Micronutrients = {};
  if (food.micronutrientsPer100g) {
    const m = food.micronutrientsPer100g;
    if (m.vitaminA !== undefined) micro.vitaminA = round1(m.vitaminA * ratio);
    if (m.vitaminC !== undefined) micro.vitaminC = round1(m.vitaminC * ratio);
    if (m.vitaminD !== undefined) micro.vitaminD = round1(m.vitaminD * ratio);
    if (m.calcium !== undefined) micro.calcium = round1(m.calcium * ratio);
    if (m.iron !== undefined) micro.iron = round1(m.iron * ratio);
    if (m.potassium !== undefined) micro.potassium = round1(m.potassium * ratio);
    if (m.sodium !== undefined) micro.sodium = round1(m.sodium * ratio);
  }
  return {
    calories: round0(food.caloriesPer100g * ratio),
    protein: round1(food.proteinPer100g * ratio),
    carbs: round1(food.carbsPer100g * ratio),
    fat: round1(food.fatPer100g * ratio),
    fiber: round1(food.fiberPer100g * ratio),
    sugar: round1(food.sugarPer100g * ratio),
    micronutrients: micro,
  };
}

const MET_TABLE: Record<ExerciseType, Record<IntensityLevel, number>> = {
  walking: { low: 2.8, moderate: 3.5, high: 4.5 },
  running: { low: 7.0, moderate: 9.8, high: 12.3 },
  cycling: { low: 4.0, moderate: 6.8, high: 10.0 },
  gym: { low: 3.5, moderate: 5.0, high: 7.0 },
  strength: { low: 3.5, moderate: 5.0, high: 6.5 },
  yoga: { low: 2.3, moderate: 3.0, high: 4.0 },
  swimming: { low: 5.8, moderate: 8.0, high: 10.3 },
  custom: { low: 3.5, moderate: 5.0, high: 7.0 },
};

/**
 * Standard MET formula: Calories = MET * weight(kg) * duration(hours)
 */
export function estimateExerciseCalories(
  type: ExerciseType,
  intensity: IntensityLevel,
  durationMinutes: number,
  weightKg: number
): number {
  const met = MET_TABLE[type]?.[intensity] ?? 4.0;
  return round0(met * Math.max(30, weightKg) * (Math.max(0, durationMinutes) / 60));
}

export function estimateStepDistanceKm(steps: number, heightCm: number = 170): number {
  // Average stride length ≈ 0.414 * height
  const strideMeters = Math.max(0.55, (heightCm / 100) * 0.414);
  return round1((steps * strideMeters) / 1000);
}

/**
 * Transparent, configurable daily health tracking score (0–100).
 * Explicitly NOT a medical diagnosis or clinical score.
 */
export function calculateDailyHealthScore(params: {
  caloriesConsumed: number;
  calorieTarget: number;
  proteinConsumed: number;
  proteinTarget: number;
  waterMl: number;
  waterTargetMl: number;
  steps: number;
  stepGoal: number;
  exerciseMinutes: number;
  hasAnyLogToday: boolean;
  streakDays: number;
}): HealthScoreBreakdown {
  // Nutrition (30 pts): balance around calorie target + protein progress
  let nutrition = 0;
  if (params.caloriesConsumed > 0 && params.calorieTarget > 0) {
    const ratio = params.caloriesConsumed / params.calorieTarget;
    const calScore = ratio <= 1.05 ? clamp(ratio, 0, 1) * 18 : clamp(1 - (ratio - 1.05) * 1.5, 0, 1) * 18;
    const protScore = clamp(params.proteinConsumed / Math.max(1, params.proteinTarget), 0, 1) * 12;
    nutrition = round0(calScore + protScore);
  }
  const hydration = round0(clamp(params.waterMl / Math.max(1, params.waterTargetMl), 0, 1) * 20);
  const steps = round0(clamp(params.steps / Math.max(1, params.stepGoal), 0, 1) * 20);
  const exercise = round0(clamp(params.exerciseMinutes / 30, 0, 1) * 15);
  const consistency = params.hasAnyLogToday ? round0(clamp(7 + Math.min(params.streakDays, 8), 0, 15)) : 0;

  return {
    total: clamp(nutrition + hydration + steps + exercise + consistency, 0, 100),
    nutrition,
    hydration,
    steps,
    exercise,
    consistency,
  };
}

export interface TransformationPrediction {
  startingWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  totalChangeKg: number;
  remainingChangeKg: number;
  avgWeeklyChangeKg: number;
  progressPercent: number;
  estimatedDateISO: string | null;
  confidence: 'insufficient_data' | 'low' | 'moderate';
  directionAligned: boolean;
  uncertaintyWeeks: number;
}

export function predictTransformation(
  logs: WeightLog[],
  startingWeightKg: number,
  targetWeightKg: number,
  fallbackCurrentWeightKg: number
): TransformationPrediction {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const start = sorted.length > 0 ? sorted[0].weightKg : startingWeightKg;
  const current = sorted.length > 0 ? sorted[sorted.length - 1].weightKg : fallbackCurrentWeightKg;
  const totalChangeKg = round1(current - start);
  const remainingChangeKg = round1(targetWeightKg - current);

  const totalDistance = Math.abs(targetWeightKg - start);
  const traveled = Math.abs(current - start);
  const movingRightWay =
    (targetWeightKg < start && current <= start) ||
    (targetWeightKg > start && current >= start) ||
    Math.abs(remainingChangeKg) < 0.2;
  const progressPercent =
    totalDistance < 0.2
      ? 100
      : movingRightWay
        ? round0(clamp((traveled / totalDistance) * 100, 0, 100))
        : 0;

  if (sorted.length < 2) {
    return {
      startingWeightKg: round1(start),
      currentWeightKg: round1(current),
      targetWeightKg: round1(targetWeightKg),
      totalChangeKg,
      remainingChangeKg,
      avgWeeklyChangeKg: 0,
      progressPercent,
      estimatedDateISO: null,
      confidence: 'insufficient_data',
      directionAligned: true,
      uncertaintyWeeks: 0,
    };
  }

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const spanDays = Math.max(1, daysBetweenISO(first.date, last.date));
  const avgWeeklyChangeKg = round1(((last.weightKg - first.weightKg) / spanDays) * 7);

  if (Math.abs(remainingChangeKg) < 0.2) {
    return {
      startingWeightKg: round1(start),
      currentWeightKg: round1(current),
      targetWeightKg: round1(targetWeightKg),
      totalChangeKg,
      remainingChangeKg: 0,
      avgWeeklyChangeKg,
      progressPercent: 100,
      estimatedDateISO: last.date,
      confidence: 'moderate',
      directionAligned: true,
      uncertaintyWeeks: 0,
    };
  }

  const directionAligned =
    (remainingChangeKg < 0 && avgWeeklyChangeKg < -0.05) ||
    (remainingChangeKg > 0 && avgWeeklyChangeKg > 0.05);

  if (!directionAligned) {
    return {
      startingWeightKg: round1(start),
      currentWeightKg: round1(current),
      targetWeightKg: round1(targetWeightKg),
      totalChangeKg,
      remainingChangeKg,
      avgWeeklyChangeKg,
      progressPercent,
      estimatedDateISO: null,
      confidence: 'low',
      directionAligned: false,
      uncertaintyWeeks: 0,
    };
  }

  const weeksRemaining = Math.min(260, Math.abs(remainingChangeKg / avgWeeklyChangeKg));
  const estDate = new Date();
  estDate.setDate(estDate.getDate() + Math.round(weeksRemaining * 7));
  const y = estDate.getFullYear();
  const m = String(estDate.getMonth() + 1).padStart(2, '0');
  const d = String(estDate.getDate()).padStart(2, '0');

  return {
    startingWeightKg: round1(start),
    currentWeightKg: round1(current),
    targetWeightKg: round1(targetWeightKg),
    totalChangeKg,
    remainingChangeKg,
    avgWeeklyChangeKg,
    progressPercent,
    estimatedDateISO: `${y}-${m}-${d}`,
    confidence: sorted.length >= 6 && spanDays >= 14 ? 'moderate' : 'low',
    directionAligned: true,
    uncertaintyWeeks: Math.max(1, Math.round(weeksRemaining * 0.25)),
  };
}
