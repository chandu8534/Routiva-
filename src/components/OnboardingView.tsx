import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Flame,
  Ruler,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  Users,
} from 'lucide-react';
import {
  type ActivityLevel,
  type BodyModelType,
  type FitnessGoal,
  type Gender,
  type UserProfile,
} from '../types/health';
import { calculateSuggestedTargets, getBMICategory, getHealthyWeightRange } from '../lib/calculations';
import { resolveBodyModel } from '../lib/bodyModel';
import { db, createDefaultGoals } from '../db/database';
import { getTodayISO } from '../lib/utils';
import { Button, Card } from './ui/Primitives';
import {
  FieldInput,
  FieldSelect,
  FormAlert,
  FormField,
  FormSection,
  SubmitButton,
} from './ui/FormKit';
import { HealthCore3D } from './ui/HealthCore3D';

interface OnboardingViewProps {
  productName: string;
  tagline: string;
  initialProfile: UserProfile;
  onComplete: () => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  productName,
  tagline,
  initialProfile,
  onComplete,
}) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(initialProfile.name || '');
  const [age, setAge] = useState(initialProfile.age || 28);
  const [gender, setGender] = useState<Gender>(initialProfile.gender || 'other');
  const [bodyModel, setBodyModel] = useState<BodyModelType>(() => resolveBodyModel(initialProfile));
  const [heightCm, setHeightCm] = useState(initialProfile.heightCm || 170);
  const [currentWeightKg, setCurrentWeightKg] = useState(initialProfile.currentWeightKg || 72);
  const [targetWeightKg, setTargetWeightKg] = useState(initialProfile.targetWeightKg || 66);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    initialProfile.activityLevel || 'moderate'
  );
  const [goal, setGoal] = useState<FitnessGoal>(initialProfile.goal || 'weight_loss');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [hipCm, setHipCm] = useState('');
  const [customCalories, setCustomCalories] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  const safeFloor = gender === 'male' ? 1500 : 1200;

  const suggested = useMemo(
    () =>
      calculateSuggestedTargets({
        weightKg: Math.max(30, currentWeightKg),
        heightCm: Math.max(100, heightCm),
        age: Math.max(13, age),
        gender,
        activityLevel,
        goal,
      }),
    [currentWeightKg, heightCm, age, gender, activityLevel, goal]
  );

  const healthyRange = useMemo(() => getHealthyWeightRange(Math.max(100, heightCm)), [heightCm]);
  const finalCalories = customCalories ?? suggested.calorieTarget;

  const validateStep1 = () => {
    if (!Number.isFinite(age) || age < 13 || age > 110) {
      setStepError('Please enter a valid age between 13 and 110 years.');
      return false;
    }
    if (!Number.isFinite(heightCm) || heightCm < 100 || heightCm > 250) {
      setStepError('Please enter a height between 100 and 250 cm.');
      return false;
    }
    if (!Number.isFinite(currentWeightKg) || currentWeightKg < 25 || currentWeightKg > 350) {
      setStepError('Please enter a current weight between 25 and 350 kg.');
      return false;
    }
    if (!Number.isFinite(targetWeightKg) || targetWeightKg < 25 || targetWeightKg > 350) {
      setStepError('Please enter a target weight between 25 and 350 kg.');
      return false;
    }
    setStepError(null);
    return true;
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setStepError(null);
    try {
      const now = new Date().toISOString();
      const profile: UserProfile = {
        id: 'default',
        name: name.trim() || 'Friend',
        age: Math.max(13, Math.min(110, Number(age) || 28)),
        gender,
        heightCm: Math.max(100, Math.min(250, Number(heightCm) || 170)),
        startingWeightKg: Math.max(25, Math.min(350, Number(currentWeightKg) || 70)),
        currentWeightKg: Math.max(25, Math.min(350, Number(currentWeightKg) || 70)),
        targetWeightKg: Math.max(25, Math.min(350, Number(targetWeightKg) || 65)),
        activityLevel,
        goal,
        bodyModel,
        onboardingCompleted: true,
        updatedAt: now,
      };
      const baseGoals = createDefaultGoals(profile);
      await db.userProfiles.put(profile);
      await db.nutritionGoals.put({
        ...baseGoals,
        calorieTarget: Math.max(safeFloor, Math.round(finalCalories)),
        customOverride: customCalories !== null,
        updatedAt: now,
      });
      await db.weightLogs.add({
        date: getTodayISO(),
        weightKg: profile.currentWeightKg,
        notes: 'Starting weight',
        timestamp: now,
      });
      const parseMeas = (v: string) => {
        const n = Number(v);
        return v.trim() && Number.isFinite(n) && n > 30 && n < 250 ? n : undefined;
      };
      const waistVal = parseMeas(waistCm);
      const chestVal = parseMeas(chestCm);
      const hipVal = parseMeas(hipCm);
      if (waistVal || chestVal || hipVal) {
        await db.bodyMeasurements.add({
          date: getTodayISO(),
          waistCm: waistVal,
          chestCm: chestVal,
          hipCm: hipVal,
          timestamp: now,
        });
      }
      onComplete();
    } catch {
      setStepError('Could not save your profile right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    const now = new Date().toISOString();
    await db.userProfiles.put({
      ...initialProfile,
      name: name.trim() || 'Friend',
      onboardingCompleted: true,
      updatedAt: now,
    });
    onComplete();
  };

  const stepsMeta = [
    { num: 1, label: 'About you' },
    { num: 2, label: 'Goal & activity' },
    { num: 3, label: 'Review targets' },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4 lg:p-8 overflow-hidden">
      {/* Vibrant animated aurora mesh */}
      <div className="aurora-bg" aria-hidden="true">
        <div className="aurora-orb-1" />
        <div className="aurora-orb-2" />
        <div className="aurora-orb-3" />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Interactive 3D Wellness Energy Core Panel */}
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-emerald-950 border border-emerald-500/25 p-5 sm:p-6 flex flex-col justify-between text-white shadow-2xl overflow-hidden min-w-0">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-bar-animated flex items-center justify-center shadow-lg">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                  <path
                    d="M3 12H7L9.5 6.5L13 18L15.5 10L17 12H21"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">{productName}</h1>
                <p className="text-xs text-emerald-300/85">{tagline}</p>
              </div>
            </div>
            <h2 className="text-xl font-bold tracking-tight mt-4 leading-snug text-balance">
              Your personal health, nutrition &amp; fitness command center.
            </h2>
          </div>

          <div className="h-60 sm:h-72 w-full min-w-0 my-3 rounded-2xl overflow-hidden">
            <HealthCore3D theme="wellness" score={76} interactiveDrag />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-[11px] text-center">
            <div className="rounded-xl bg-white/5 py-2">
              <div className="font-semibold text-amber-300 font-mono-num">{heightCm} cm</div>
              <div className="text-emerald-100/60">Height</div>
            </div>
            <div className="rounded-xl bg-white/5 py-2">
              <div className="font-semibold text-cyan-300 font-mono-num">{currentWeightKg} kg</div>
              <div className="text-emerald-100/60">Current</div>
            </div>
            <div className="rounded-xl bg-white/5 py-2">
              <div className="font-semibold text-emerald-300 font-mono-num">{targetWeightKg} kg</div>
              <div className="text-emerald-100/60">Target</div>
            </div>
          </div>
        </div>

        {/* Right Setup Form Card */}
        <Card
          tilt
          className="lg:col-span-7 p-5 sm:p-7 lg:p-8 flex flex-col justify-between rounded-3xl bg-gradient-to-br from-emerald-500/[0.04] via-[var(--bg-surface)] to-blue-500/[0.04] border-[var(--border-strong)]/60 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.28)]"
        >
          <div>
            {/* Progress Stepper */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[var(--border-color)]/80">
              <div className="flex items-center gap-1.5 sm:gap-2">
                {stepsMeta.map((s, idx) => {
                  const active = step === s.num;
                  const done = step > s.num;
                  return (
                    <React.Fragment key={s.num}>
                      <button
                        type="button"
                        onClick={() => {
                          if (s.num < step || (s.num === 2 && validateStep1())) {
                            setStep(s.num);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                            : done
                              ? 'bg-[var(--bg-subtle)] text-[var(--accent)] border border-transparent'
                              : 'text-[var(--text-muted)] border border-transparent'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] font-mono-num ${
                            active
                              ? 'bg-emerald-500 text-white'
                              : done
                                ? 'bg-teal-500/20 text-teal-600 dark:text-teal-300'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                          }`}
                        >
                          {done ? <Check className="w-2.5 h-2.5" /> : s.num}
                        </span>
                        <span className="hidden sm:inline">{s.label}</span>
                      </button>
                      {idx < stepsMeta.length - 1 && (
                        <span className="w-3 h-px bg-[var(--border-strong)]" aria-hidden="true" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleSkip}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2 py-1 rounded-lg hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                Skip for now
              </button>
            </div>

            {stepError && (
              <div className="mb-4">
                <FormAlert variant="error">{stepError}</FormAlert>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold gradient-text-animated tracking-tight">
                    Set up your private profile
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                    Everything stays stored locally on your device. No account required.
                  </p>
                </div>

                <FormSection
                  icon={<User className="w-3.5 h-3.5" />}
                  title="Basic details"
                  description="Used to estimate your daily energy needs and initialize your 3D avatar."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <FormField htmlFor="ob-name" label="First name" optional>
                      <FieldInput
                        id="ob-name"
                        leftIcon={<User className="w-4 h-4" />}
                        placeholder="e.g. Ananya"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </FormField>

                    <FormField htmlFor="ob-gender" label="Gender" hint="For BMR equation estimate">
                      <FieldSelect
                        id="ob-gender"
                        leftIcon={<Users className="w-4 h-4" />}
                        value={gender}
                        onChange={(e) => {
                          const g = e.target.value as Gender;
                          setGender(g);
                          if (g === 'male' || g === 'female') setBodyModel(g);
                        }}
                      >
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="other">Prefer neutral estimate</option>
                      </FieldSelect>
                    </FormField>

                    <div className="sm:col-span-2">
                      <FormField label="3D body model" hint="Updates your transformation simulator preview">
                        <div className="grid grid-cols-2 gap-2.5">
                          {(['female', 'male'] as BodyModelType[]).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setBodyModel(m)}
                              className={`min-h-[44px] py-2.5 px-4 rounded-xl border text-xs font-semibold capitalize transition-all cursor-pointer flex items-center justify-center gap-2 ${
                                bodyModel === m
                                  ? 'bg-gradient-to-r from-[#072017] to-[#0c3124] text-[#facc15] border-[#ec4899] shadow-md shadow-emerald-950/30'
                                  : 'bg-[var(--bg-surface-solid)] dark:bg-slate-900/60 border-[var(--border-strong)]/70 text-[var(--text-secondary)] hover:border-[var(--accent)]/50'
                              }`}
                            >
                              {bodyModel === m && <Check className="w-3.5 h-3.5 text-[#f9a8d4]" />}
                              {m} 3D Model
                            </button>
                          ))}
                        </div>
                      </FormField>
                    </div>
                  </div>
                </FormSection>

                <FormSection icon={<Scale className="w-3.5 h-3.5" />} title="Body metrics">
                  <div className="grid grid-cols-2 gap-3.5">
                    <FormField htmlFor="ob-age" label="Age" required>
                      <FieldInput
                        id="ob-age"
                        type="number"
                        inputMode="numeric"
                        min={13}
                        max={110}
                        leftIcon={<Calendar className="w-4 h-4" />}
                        unit="yrs"
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                      />
                    </FormField>

                    <FormField htmlFor="ob-height" label="Height" required>
                      <FieldInput
                        id="ob-height"
                        type="number"
                        inputMode="decimal"
                        min={100}
                        max={250}
                        leftIcon={<Ruler className="w-4 h-4" />}
                        unit="cm"
                        value={heightCm}
                        onChange={(e) => setHeightCm(Number(e.target.value))}
                      />
                    </FormField>

                    <FormField htmlFor="ob-weight" label="Current weight" required>
                      <FieldInput
                        id="ob-weight"
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min={25}
                        max={350}
                        leftIcon={<Scale className="w-4 h-4" />}
                        unit="kg"
                        value={currentWeightKg}
                        onChange={(e) => setCurrentWeightKg(Number(e.target.value))}
                      />
                    </FormField>

                    <FormField htmlFor="ob-target" label="Target weight" required>
                      <FieldInput
                        id="ob-target"
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min={25}
                        max={350}
                        leftIcon={<Target className="w-4 h-4" />}
                        unit="kg"
                        value={targetWeightKg}
                        onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <FormField htmlFor="ob-waist" label="Waist" optional>
                      <FieldInput
                        id="ob-waist"
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        unit="cm"
                        placeholder="82"
                        value={waistCm}
                        onChange={(e) => setWaistCm(e.target.value)}
                      />
                    </FormField>
                    <FormField htmlFor="ob-chest" label="Chest" optional>
                      <FieldInput
                        id="ob-chest"
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        unit="cm"
                        placeholder="94"
                        value={chestCm}
                        onChange={(e) => setChestCm(e.target.value)}
                      />
                    </FormField>
                    <FormField htmlFor="ob-hip" label="Hip" optional>
                      <FieldInput
                        id="ob-hip"
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        unit="cm"
                        placeholder="96"
                        value={hipCm}
                        onChange={(e) => setHipCm(e.target.value)}
                      />
                    </FormField>
                  </div>
                </FormSection>

                <div className="flex justify-end pt-2">
                  <SubmitButton
                    type="button"
                    onClick={() => {
                      if (validateStep1()) setStep(2);
                    }}
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Continue
                  </SubmitButton>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold gradient-text-animated tracking-tight">
                    Goal and daily activity
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                    We use the Mifflin-St Jeor equation with safe calorie guardrails.
                  </p>
                </div>

                <FormField label="Primary fitness goal" required>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {(
                      [
                        [
                          'weight_loss',
                          'Weight loss',
                          'Moderate, sustainable deficit',
                          'from-emerald-500/15 to-cyan-500/15 border-emerald-400/60',
                        ],
                        [
                          'maintenance',
                          'Weight maintenance',
                          'Balance energy intake',
                          'from-blue-500/15 to-indigo-500/15 border-blue-400/60',
                        ],
                        [
                          'weight_gain',
                          'Weight gain',
                          'Gradual, healthy surplus',
                          'from-amber-500/15 to-orange-500/15 border-amber-400/60',
                        ],
                        [
                          'muscle_building',
                          'Muscle building',
                          'Higher protein & slight surplus',
                          'from-violet-500/15 to-fuchsia-500/15 border-violet-400/60',
                        ],
                        [
                          'general_fitness',
                          'General fitness',
                          'Steady habits & energy',
                          'from-teal-500/15 to-sky-500/15 border-teal-400/60',
                        ],
                      ] as Array<[FitnessGoal, string, string, string]>
                    ).map(([val, title, sub, activeStyle]) => {
                      const active = goal === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            setGoal(val);
                            setCustomCalories(null);
                          }}
                          className={`text-left p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex items-start justify-between gap-2 ${
                            active
                              ? `bg-gradient-to-br ${activeStyle} shadow-sm`
                              : 'bg-[var(--bg-surface-solid)] dark:bg-slate-900/60 border-[var(--border-color)] hover:border-[var(--accent)]/45'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-semibold text-[var(--text-primary)]">{title}</div>
                            <div className="text-xs text-[var(--text-muted)] mt-0.5">{sub}</div>
                          </div>
                          {active && (
                            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </FormField>

                <FormField
                  htmlFor="ob-activity"
                  label="Activity level"
                  required
                  hint="Helps calibrate your daily maintenance calories (TDEE)."
                >
                  <FieldSelect
                    id="ob-activity"
                    leftIcon={<Activity className="w-4 h-4" />}
                    value={activityLevel}
                    onChange={(e) => {
                      setActivityLevel(e.target.value as ActivityLevel);
                      setCustomCalories(null);
                    }}
                  >
                    <option value="sedentary">Sedentary (desk job, minimal exercise)</option>
                    <option value="light">Lightly active (1–3 days/week)</option>
                    <option value="moderate">Moderately active (3–5 days/week)</option>
                    <option value="active">Very active (6–7 days/week)</option>
                    <option value="very_active">
                      Extra active (physical job or twice daily training)
                    </option>
                  </FieldSelect>
                </FormField>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2">
                  <Button variant="ghost" type="button" onClick={() => setStep(1)}>
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </Button>
                  <SubmitButton
                    type="button"
                    onClick={() => setStep(3)}
                    icon={<Sparkles className="w-4 h-4" />}
                  >
                    Calculate targets
                  </SubmitButton>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold gradient-text-animated tracking-tight">
                    Your estimated daily targets
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    All calorie, BMI, BMR, and TDEE figures are scientific approximations — not medical advice.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/12 to-teal-500/12 border border-emerald-500/25">
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">BMI (approx.)</div>
                    <div className="font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                      {suggested.bmi}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {getBMICategory(suggested.bmi)}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-500/12 to-blue-500/12 border border-sky-500/25">
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">BMR</div>
                    <div className="font-mono-num text-lg font-bold text-sky-700 dark:text-sky-300 mt-1">
                      {suggested.bmr}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">kcal / day</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-violet-500/12 to-indigo-500/12 border border-violet-500/25">
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">TDEE</div>
                    <div className="font-mono-num text-lg font-bold text-violet-700 dark:text-violet-300 mt-1">
                      {suggested.tdee}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">kcal / day</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/12 to-orange-500/12 border border-amber-500/25">
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">Healthy range</div>
                    <div className="font-mono-num text-sm font-bold text-amber-700 dark:text-amber-300 mt-1.5">
                      {healthyRange.minKg}–{healthyRange.maxKg}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">kg</div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface-solid)]/60 dark:bg-slate-900/50 p-4 space-y-3.5">
                  <FormField
                    htmlFor="ob-cal"
                    label="Daily calorie target"
                    badge={`Safe min: ${safeFloor} kcal`}
                    hint="Adjust anytime later from Settings."
                  >
                    <FieldInput
                      id="ob-cal"
                      type="number"
                      inputMode="numeric"
                      min={safeFloor}
                      max={6000}
                      leftIcon={<Flame className="w-4 h-4" />}
                      unit="kcal"
                      value={finalCalories}
                      onChange={(e) => setCustomCalories(Number(e.target.value))}
                    />
                  </FormField>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-secondary)] pt-1 border-t border-[var(--border-color)]/70">
                    <span>
                      Protein:{' '}
                      <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                        {suggested.proteinGrams} g
                      </strong>
                    </span>
                    <span>
                      Carbs:{' '}
                      <strong className="font-mono-num text-blue-600 dark:text-blue-400">
                        {suggested.carbsGrams} g
                      </strong>
                    </span>
                    <span>
                      Fat:{' '}
                      <strong className="font-mono-num text-amber-600 dark:text-amber-400">
                        {suggested.fatGrams} g
                      </strong>
                    </span>
                    <span>
                      Water:{' '}
                      <strong className="font-mono-num text-sky-600 dark:text-sky-400">
                        {suggested.waterMl} ml
                      </strong>
                    </span>
                    <span>
                      Steps:{' '}
                      <strong className="font-mono-num text-indigo-600 dark:text-indigo-400">
                        {suggested.stepGoal.toLocaleString()}
                      </strong>
                    </span>
                  </div>
                </div>

                {suggested.safeFloorApplied && (
                  <FormAlert variant="warning">
                    We kept your target at the safe daily floor ({safeFloor} kcal). Extreme deficits
                    are avoided to protect nutrition and energy.
                  </FormAlert>
                )}

                <FormAlert variant="info">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    Your records remain on this device in IndexedDB unless you choose to export or
                    enable optional encrypted backup.
                  </span>
                </FormAlert>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2">
                  <Button variant="ghost" type="button" onClick={() => setStep(2)}>
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </Button>
                  <SubmitButton
                    type="button"
                    loading={saving}
                    loadingLabel="Setting up…"
                    onClick={handleSave}
                    icon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Start tracking
                  </SubmitButton>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
