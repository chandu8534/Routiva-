import React, { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { type FoodDiaryEntry, type NutritionGoals } from '../types/health';
import { round0, round1 } from '../lib/utils';
import { Card, ProgressBar } from './ui/Primitives';
import { SectionHero3D } from './ui/SectionHero3D';

interface NutritionViewProps {
  selectedDate: string;
  goals: NutritionGoals;
  foodLogs: FoodDiaryEntry[];
}

export const NutritionView: React.FC<NutritionViewProps> = ({ selectedDate, goals, foodLogs }) => {
  const day = useMemo(() => {
    const entries = foodLogs.filter((f) => f.date === selectedDate);
    const calories = round0(entries.reduce((s, e) => s + e.calories, 0));
    const protein = round1(entries.reduce((s, e) => s + e.protein, 0));
    const carbs = round1(entries.reduce((s, e) => s + e.carbs, 0));
    const fat = round1(entries.reduce((s, e) => s + e.fat, 0));
    const fiber = round1(entries.reduce((s, e) => s + e.fiber, 0));
    const sugar = round1(entries.reduce((s, e) => s + e.sugar, 0));

    const micro = entries.reduce(
      (acc, e) => ({
        vitaminA: round1(acc.vitaminA + (e.micronutrients?.vitaminA ?? 0)),
        vitaminC: round1(acc.vitaminC + (e.micronutrients?.vitaminC ?? 0)),
        vitaminD: round1(acc.vitaminD + (e.micronutrients?.vitaminD ?? 0)),
        calcium: round0(acc.calcium + (e.micronutrients?.calcium ?? 0)),
        iron: round1(acc.iron + (e.micronutrients?.iron ?? 0)),
        potassium: round0(acc.potassium + (e.micronutrients?.potassium ?? 0)),
        sodium: round0(acc.sodium + (e.micronutrients?.sodium ?? 0)),
      }),
      { vitaminA: 0, vitaminC: 0, vitaminD: 0, calcium: 0, iron: 0, potassium: 0, sodium: 0 }
    );

    const pCal = protein * 4;
    const cCal = carbs * 4;
    const fCal = fat * 9;
    const sumCal = Math.max(1, pCal + cCal + fCal);
    const pie = [
      { name: 'Protein', value: round0(pCal), pct: round0((pCal / sumCal) * 100), color: '#0d9468' },
      { name: 'Carbs', value: round0(cCal), pct: round0((cCal / sumCal) * 100), color: '#2563eb' },
      { name: 'Fat', value: round0(fCal), pct: round0((fCal / sumCal) * 100), color: '#d97706' },
    ];

    return { entries, calories, protein, carbs, fat, fiber, sugar, micro, pie };
  }, [foodLogs, selectedDate]);

  const microRows = [
    { name: 'Vitamin A', value: day.micro.vitaminA, unit: 'mcg', ref: 900 },
    { name: 'Vitamin C', value: day.micro.vitaminC, unit: 'mg', ref: 90 },
    { name: 'Vitamin D', value: day.micro.vitaminD, unit: 'mcg', ref: 15 },
    { name: 'Calcium', value: day.micro.calcium, unit: 'mg', ref: 1000 },
    { name: 'Iron', value: day.micro.iron, unit: 'mg', ref: 18 },
    { name: 'Potassium', value: day.micro.potassium, unit: 'mg', ref: 3500 },
    { name: 'Sodium', value: day.micro.sodium, unit: 'mg', ref: 2300 },
  ];

  const microGradients = [
    'linear-gradient(90deg, #f59e0b, #f97316)',
    'linear-gradient(90deg, #10b981, #14b8a6)',
    'linear-gradient(90deg, #eab308, #f59e0b)',
    'linear-gradient(90deg, #0ea5e9, #3b82f6)',
    'linear-gradient(90deg, #f43f5e, #ec4899)',
    'linear-gradient(90deg, #8b5cf6, #6366f1)',
    'linear-gradient(90deg, #06b6d4, #10b981)',
  ];

  const macroScore = Math.min(100, Math.round((day.calories / Math.max(1, goals.calorieTarget)) * 100));

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="nutrition"
        eyebrow="Macro & Micro Breakdown"
        title="Nutrition Profile"
        subtitle="See your energy split across protein, carbohydrates, fat, dietary fiber, sugar, and key vitamins & minerals."
        icon={<PieChartIcon className="w-5 h-5" />}
        score={macroScore}
        stats={[
          { label: 'Total Energy', value: `${day.calories} kcal` },
          { label: 'Protein', value: `${day.protein}g` },
          { label: 'Fiber', value: `${day.fiber}g` },
          { label: 'Entries', value: `${day.entries.length}` },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card tilt className="lg:col-span-5 flex flex-col items-center bg-gradient-to-br from-teal-500/8 via-[var(--bg-surface)] to-fuchsia-500/8 border-teal-400/25">
          <h3 className="text-sm font-bold self-start">Macronutrient energy split</h3>
          <p className="text-xs text-[var(--text-muted)] self-start mb-3">{selectedDate} · {day.calories} kcal total</p>
          {day.calories === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Log meals on {selectedDate} to see macro split.
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={day.pie} dataKey="value" nameKey="name" innerRadius={56} outerRadius={84} paddingAngle={3}>
                    {day.pie.map((p) => (
                      <Cell key={p.name} fill={p.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => `${val} kcal`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="grid grid-cols-3 gap-4 w-full pt-3 border-t border-[var(--border-color)] text-center text-xs">
            {day.pie.map((p) => (
              <div key={p.name}>
                <div className="text-[var(--text-muted)]">{p.name}</div>
                <div className="font-mono-num font-bold" style={{ color: p.color }}>{day.calories > 0 ? `${p.pct}%` : '—'}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card tilt className="lg:col-span-7 space-y-4 border-sky-400/25">
          <h3 className="text-sm font-bold">Macro, fiber & sugar targets</h3>
          {[
            ['Protein', day.protein, goals.proteinGrams, 'g', 'linear-gradient(90deg, #10b981, #14b8a6)'],
            ['Carbohydrates', day.carbs, goals.carbsGrams, 'g', 'linear-gradient(90deg, #3b82f6, #06b6d4)'],
            ['Total Fat', day.fat, goals.fatGrams, 'g', 'linear-gradient(90deg, #f59e0b, #f97316)'],
            ['Dietary Fiber', day.fiber, goals.fiberGrams, 'g', 'linear-gradient(90deg, #059669, #22c55e)'],
            ['Sugar (limit)', day.sugar, goals.sugarLimitGrams, 'g', 'linear-gradient(90deg, #e11d48, #ec4899)'],
          ].map(([label, val, max, unit, gradient]) => (
            <div key={label as string} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">{label}</span>
                <span className="font-mono-num font-medium text-[var(--text-secondary)]">
                  {val}{unit} / {max}{unit}
                </span>
              </div>
              <ProgressBar value={val as number} max={max as number} gradient={gradient as string} height={8} />
            </div>
          ))}
        </Card>
      </div>

      <Card tilt className="bg-gradient-to-br from-violet-500/6 via-[var(--bg-surface)] to-cyan-500/6 border-violet-400/20">
        <div className="mb-4">
          <h3 className="text-sm font-bold">Vitamins & minerals (reference estimates)</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Summed from foods with published reference micronutrient data. Custom/AI-estimated items may omit micronutrients.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
          {microRows.map((m, i) => (
            <div key={m.name} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-primary)] font-semibold">{m.name}</span>
                <span className="font-mono-num text-[var(--text-muted)]">{m.value} / {m.ref} {m.unit}</span>
              </div>
              <ProgressBar value={m.value} max={m.ref} gradient={microGradients[i % microGradients.length]} height={7} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
