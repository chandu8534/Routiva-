import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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
import { calculateBMI, getBMICategory } from './calculations';
import { downloadTextFile, round0, round1, sanitizeCsvCell } from './utils';

export function exportFoodDiaryCSV(entries: FoodDiaryEntry[], filename = 'food-diary.csv') {
  const headers = [
    'Date',
    'Meal',
    'Food Name',
    'Brand',
    'Quantity',
    'Unit',
    'Grams',
    'Calories (kcal)',
    'Protein (g)',
    'Carbs (g)',
    'Fat (g)',
    'Fiber (g)',
    'Sugar (g)',
    'Source',
    'Status',
  ];
  const rows = entries.map((e) => [
    e.date,
    e.mealCategory,
    e.foodName,
    e.brand ?? '',
    e.quantity,
    e.unit,
    e.grams,
    e.calories,
    e.protein,
    e.carbs,
    e.fat,
    e.fiber,
    e.sugar,
    e.dataSource,
    e.verificationStatus,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\n');
  downloadTextFile(filename, csv, 'text/csv;charset=utf-8;');
}

export function generateHealthPDFReport(params: {
  productName: string;
  profile: UserProfile;
  goals: NutritionGoals;
  foodLogs: FoodDiaryEntry[];
  waterLogs: WaterLog[];
  stepLogs: StepLog[];
  exerciseLogs: ExerciseLog[];
  weightLogs: WeightLog[];
  measurements: BodyMeasurementLog[];
  rangeLabel: string;
}) {
  const doc = new jsPDF();
  const { productName, profile, goals, foodLogs, waterLogs, stepLogs, exerciseLogs, weightLogs, measurements, rangeLabel } = params;

  // Header
  doc.setFontSize(18);
  doc.setTextColor(13, 148, 104);
  doc.text(productName, 14, 18);
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(`Health & Transformation Report · ${rangeLabel}`, 14, 25);
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleDateString()} · Estimates only — not medical advice.`, 14, 30);

  // Profile summary
  const bmi = calculateBMI(profile.currentWeightKg, profile.heightCm);
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Profile Summary', 14, 42);
  autoTable(doc, {
    startY: 45,
    head: [['Metric', 'Value', 'Target / Note']],
    body: [
      ['Name', profile.name || 'User', `${profile.age} yrs · ${profile.gender}`],
      ['Height', `${profile.heightCm} cm`, `Goal: ${profile.goal.replace('_', ' ')}`],
      ['Current Weight', `${profile.currentWeightKg} kg`, `Target: ${profile.targetWeightKg} kg`],
      ['BMI (approx.)', `${bmi}`, getBMICategory(bmi)],
      ['Daily Calorie Target', `${goals.calorieTarget} kcal`, `P ${goals.proteinGrams}g · C ${goals.carbsGrams}g · F ${goals.fatGrams}g`],
      ['Hydration / Steps', `${goals.waterMl} ml / day`, `${goals.stepGoal.toLocaleString()} steps / day`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [13, 148, 104] },
    styles: { fontSize: 9 },
  });

  // Nutrition summary
  const totalCal = foodLogs.reduce((s, f) => s + f.calories, 0);
  const totalP = round1(foodLogs.reduce((s, f) => s + f.protein, 0));
  const totalC = round1(foodLogs.reduce((s, f) => s + f.carbs, 0));
  const totalF = round1(foodLogs.reduce((s, f) => s + f.fat, 0));
  const uniqueFoodDays = Math.max(1, new Set(foodLogs.map((f) => f.date)).size);

  const totalWater = waterLogs.reduce((s, w) => s + w.amountMl, 0);
  const uniqueWaterDays = Math.max(1, new Set(waterLogs.map((w) => w.date)).size);

  const totalSteps = stepLogs.reduce((s, st) => s + st.steps, 0);
  const uniqueStepDays = Math.max(1, new Set(stepLogs.map((st) => st.date)).size);

  const totalExMin = exerciseLogs.reduce((s, ex) => s + ex.durationMinutes, 0);
  const totalExCal = exerciseLogs.reduce((s, ex) => s + ex.caloriesBurned, 0);

  const afterProfileY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 100;
  doc.setFontSize(12);
  doc.text('Period Totals & Daily Averages', 14, afterProfileY + 12);
  autoTable(doc, {
    startY: afterProfileY + 15,
    head: [['Category', 'Total Recorded', 'Daily Average']],
    body: [
      ['Calories Consumed', `${round0(totalCal)} kcal (${foodLogs.length} items)`, `${round0(totalCal / uniqueFoodDays)} kcal / logged day`],
      ['Macros (P / C / F)', `${totalP}g / ${totalC}g / ${totalF}g`, `${round1(totalP / uniqueFoodDays)}g / ${round1(totalC / uniqueFoodDays)}g / ${round1(totalF / uniqueFoodDays)}g`],
      ['Water Intake', `${round0(totalWater)} ml`, `${round0(totalWater / uniqueWaterDays)} ml / logged day`],
      ['Steps', `${totalSteps.toLocaleString()} steps`, `${round0(totalSteps / uniqueStepDays).toLocaleString()} steps / logged day`],
      ['Exercise (separate)', `${totalExMin} min · ~${totalExCal} kcal`, `${exerciseLogs.length} sessions`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [13, 148, 104] },
    styles: { fontSize: 9 },
  });

  if (weightLogs.length > 0) {
    const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 160;
    doc.setFontSize(12);
    doc.text('Recent Weight Logs', 14, afterSummaryY + 12);
    autoTable(doc, {
      startY: afterSummaryY + 15,
      head: [['Date', 'Weight (kg)', 'Body Fat %', 'Notes']],
      body: weightLogs.slice(-15).map((w) => [
        w.date,
        `${w.weightKg}`,
        w.bodyFatPercent ? `${w.bodyFatPercent}%` : '—',
        w.notes ?? '',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 8.5 },
    });
  }

  if (measurements.length > 0) {
    const afterWeightY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;
    if (afterWeightY > 235) doc.addPage();
    const startY = afterWeightY > 235 ? 20 : afterWeightY + 12;
    doc.setFontSize(12);
    doc.text('Body Measurements (cm)', 14, startY);
    autoTable(doc, {
      startY: startY + 3,
      head: [['Date', 'Waist', 'Chest', 'Arm', 'Thigh', 'Hip']],
      body: measurements.slice(-10).map((m) => [
        m.date,
        m.waistCm ?? '—',
        m.chestCm ?? '—',
        m.armCm ?? '—',
        m.thighCm ?? '—',
        m.hipCm ?? '—',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 8.5 },
    });
  }

  doc.save(`health-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
