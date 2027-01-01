import React, { useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Calendar,
  Clock,
  Download,
  Droplets,
  FileDown,
  Flame,
  Footprints,
  Globe,
  KeyRound,
  Lock,
  Palette,
  Ruler,
  Save,
  Scale,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import {
  type AccentTheme,
  type ActivityLevel,
  type BodyMeasurementLog,
  type ExerciseLog,
  type FitnessGoal,
  type FoodDiaryEntry,
  type Gender,
  type Language,
  type NotificationHistoryItem,
  type NotificationSettings,
  type NutritionGoals,
  type ReminderSchedule,
  type StepLog,
  type ThemeMode,
  type UserPreferences,
  type UserProfile,
  type WaterLog,
  type WeightLog,
} from '../types/health';
import { type TranslationDict } from '../i18n/translations';
import {
  clearAllPersonalData,
  createDefaultGoals,
  db,
  exportAllLocalData,
  restoreLocalData,
} from '../db/database';
import {
  decryptBackupPayload,
  encryptBackupPayload,
  type EncryptedBackupEnvelope,
} from '../lib/cryptoBackup';
import { exportFoodDiaryCSV, generateHealthPDFReport } from '../lib/exports';
import { downloadTextFile } from '../lib/utils';
import { Button, Modal, SegmentedTabs } from './ui/Primitives';
import {
  FieldInput,
  FieldSelect,
  FormAlert,
  FormCard,
  FormField,
  FormSection,
  FormToggle,
  SubmitButton,
} from './ui/FormKit';
import { SectionHero3D } from './ui/SectionHero3D';

interface SettingsViewProps {
  profile: UserProfile;
  goals: NutritionGoals;
  preferences: UserPreferences;
  reminders: ReminderSchedule[];
  notifSettings: NotificationSettings;
  notifHistory: NotificationHistoryItem[];
  foodLogs: FoodDiaryEntry[];
  waterLogs: WaterLog[];
  stepLogs: StepLog[];
  exerciseLogs: ExerciseLog[];
  weightLogs: WeightLog[];
  measurements: BodyMeasurementLog[];
  t: TranslationDict;
  onFeedback: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  goals,
  preferences,
  reminders,
  notifSettings,
  notifHistory,
  foodLogs,
  waterLogs,
  stepLogs,
  exerciseLogs,
  weightLogs,
  measurements,
  t,
  onFeedback,
}) => {
  const [tab, setTab] = useState('profile');
  const [draftProfile, setDraftProfile] = useState(profile);
  const [draftGoals, setDraftGoals] = useState(goals);
  const [draftProductName, setDraftProductName] = useState(preferences.productName);
  const [passphrase, setPassphrase] = useState('');
  const [restorePassphrase, setRestorePassphrase] = useState('');
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | 'security' | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savedProfile, setSavedProfile] = useState(false);
  const [savingGoals, setSavingGoals] = useState(false);
  const [savedGoals, setSavedGoals] = useState(false);
  const [savedBrand, setSavedBrand] = useState(false);
  const [encrypting, setEncrypting] = useState(false);
  const [decrypting, setDecrypting] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupSuccess, setBackupSuccess] = useState<string | null>(null);

  const restoreInputRef = useRef<HTMLInputElement>(null);
  const encRestoreInputRef = useRef<HTMLInputElement>(null);

  const saveProfileAndGoals = async (recalc: boolean) => {
    if (recalc) {
      if (savingProfile) return;
      setSavingProfile(true);
    } else {
      if (savingGoals) return;
      setSavingGoals(true);
    }
    try {
      const now = new Date().toISOString();
      const updatedProfile = { ...draftProfile, updatedAt: now };
      await db.userProfiles.put(updatedProfile);
      if (recalc) {
        const next = createDefaultGoals(updatedProfile);
        setDraftGoals(next);
        await db.nutritionGoals.put(next);
        setSavedProfile(true);
        setTimeout(() => setSavedProfile(false), 2000);
        onFeedback('Saved profile & recalculated safe daily targets');
      } else {
        await db.nutritionGoals.put({ ...draftGoals, customOverride: true, updatedAt: now });
        setSavedGoals(true);
        setTimeout(() => setSavedGoals(false), 2000);
        onFeedback('Saved custom profile & daily targets');
      }
    } finally {
      setSavingProfile(false);
      setSavingGoals(false);
    }
  };

  const updatePrefs = async (patch: Partial<UserPreferences>) => {
    await db.userPreferences.put({
      ...preferences,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleApplyBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePrefs({ productName: draftProductName.trim() || 'HEALTH TRACKER' });
    setSavedBrand(true);
    setTimeout(() => setSavedBrand(false), 2000);
    onFeedback('Updated product name');
  };

  const requestNotificationPermission = async () => {
    if (typeof Notification === 'undefined') {
      onFeedback('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    await db.notificationSettings.put({
      ...notifSettings,
      browserPermission: perm,
      updatedAt: new Date().toISOString(),
    });
    if (perm === 'granted') {
      await db.notificationHistory.add({
        title: 'Notifications enabled',
        body: 'Friendly reminders are active based on your configured routine.',
        category: 'system',
        timestamp: new Date().toISOString(),
        read: false,
      });
      onFeedback('Browser notifications enabled');
    } else {
      onFeedback(`Notification permission: ${perm}`);
    }
  };

  const handleExportJson = async () => {
    const data = await exportAllLocalData();
    downloadTextFile(
      `health-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(data, null, 2),
      'application/json'
    );
    onFeedback('Exported plain JSON backup');
  };

  const handleExportEncrypted = async (e: React.FormEvent) => {
    e.preventDefault();
    setBackupError(null);
    setBackupSuccess(null);
    if (passphrase.length < 8) {
      setBackupError('Use a passphrase of at least 8 characters to encrypt your backup.');
      return;
    }
    setEncrypting(true);
    try {
      const raw = await exportAllLocalData();
      const encrypted = await encryptBackupPayload(raw, passphrase);
      downloadTextFile(
        `health-tracker-encrypted-${new Date().toISOString().slice(0, 10)}.htbak.json`,
        JSON.stringify(encrypted, null, 2),
        'application/json'
      );
      setPassphrase('');
      setBackupSuccess('Encrypted AES-256-GCM backup downloaded safely.');
      onFeedback('Encrypted AES-256-GCM backup downloaded');
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Encryption failed.');
    } finally {
      setEncrypting(false);
    }
  };

  const handleRestorePlain = async (file?: File) => {
    if (!file) return;
    setBackupError(null);
    try {
      const parsed = JSON.parse(await file.text());
      await restoreLocalData(parsed);
      setBackupSuccess('Plain JSON backup restored successfully.');
      onFeedback('Backup restored successfully');
    } catch (e) {
      setBackupError(e instanceof Error ? e.message : 'Invalid backup JSON file.');
      onFeedback(e instanceof Error ? e.message : 'Invalid backup JSON file.');
    }
  };

  const handleRestoreEncrypted = async (file?: File) => {
    if (!file) return;
    setBackupError(null);
    setBackupSuccess(null);
    if (restorePassphrase.length < 8) {
      setBackupError('Enter your backup passphrase (8+ characters) before selecting the file.');
      return;
    }
    setDecrypting(true);
    try {
      const envelope = JSON.parse(await file.text()) as EncryptedBackupEnvelope;
      const decrypted = await decryptBackupPayload(envelope, restorePassphrase);
      await restoreLocalData(decrypted as Record<string, unknown>);
      setRestorePassphrase('');
      setBackupSuccess('Encrypted backup decrypted and restored.');
      onFeedback('Encrypted backup decrypted and restored');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to decrypt backup.';
      setBackupError(msg);
      onFeedback(msg);
    } finally {
      setDecrypting(false);
    }
  };

  const handleDeleteAll = async () => {
    await clearAllPersonalData();
    setConfirmDeleteOpen(false);
    onFeedback('All personal local records deleted');
  };

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="settings"
        eyebrow="Preferences & Privacy"
        title="Settings & Data Control"
        subtitle="Customize your profile, targets, theme colors, language, reminders, and AES-256-GCM encrypted local backups."
        icon={<SettingsIcon className="w-5 h-5" />}
        score={82}
        stats={[
          { label: 'Theme', value: preferences.accent },
          { label: 'Language', value: preferences.language.toUpperCase() },
          { label: 'Storage', value: 'Local IndexedDB' },
        ]}
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'profile', label: t.settings.profileSection },
          { value: 'appearance', label: t.settings.appearanceSection },
          { value: 'reminders', label: 'Routine & Reminders' },
          { value: 'privacy', label: 'Privacy & Backups' },
        ]}
      />

      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <FormCard
            tone="sky"
            icon={<User className="w-5 h-5" />}
            title="Personal profile"
            description="Your details drive BMI, BMR, TDEE, and body simulator proportions."
          >
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                saveProfileAndGoals(true);
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField htmlFor="st-name" label="Display name" className="sm:col-span-2">
                  <FieldInput
                    id="st-name"
                    leftIcon={<User className="w-4 h-4" />}
                    placeholder="Your name"
                    value={draftProfile.name}
                    onChange={(e) => setDraftProfile({ ...draftProfile, name: e.target.value })}
                  />
                </FormField>

                <FormField htmlFor="st-age" label="Age">
                  <FieldInput
                    id="st-age"
                    type="number"
                    inputMode="numeric"
                    min={13}
                    max={110}
                    leftIcon={<Calendar className="w-4 h-4" />}
                    unit="yrs"
                    value={draftProfile.age}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, age: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField htmlFor="st-gender" label="Gender">
                  <FieldSelect
                    id="st-gender"
                    leftIcon={<Users className="w-4 h-4" />}
                    value={draftProfile.gender}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, gender: e.target.value as Gender })
                    }
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Neutral</option>
                  </FieldSelect>
                </FormField>

                <FormField htmlFor="st-height" label="Height">
                  <FieldInput
                    id="st-height"
                    type="number"
                    inputMode="decimal"
                    leftIcon={<Ruler className="w-4 h-4" />}
                    unit="cm"
                    value={draftProfile.heightCm}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, heightCm: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField htmlFor="st-target-weight" label="Target weight">
                  <FieldInput
                    id="st-target-weight"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    leftIcon={<Scale className="w-4 h-4" />}
                    unit="kg"
                    value={draftProfile.targetWeightKg}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, targetWeightKg: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField htmlFor="st-activity" label="Activity level" className="sm:col-span-2">
                  <FieldSelect
                    id="st-activity"
                    leftIcon={<Activity className="w-4 h-4" />}
                    value={draftProfile.activityLevel}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        activityLevel: e.target.value as ActivityLevel,
                      })
                    }
                  >
                    <option value="sedentary">Sedentary</option>
                    <option value="light">Lightly active</option>
                    <option value="moderate">Moderately active</option>
                    <option value="active">Very active</option>
                    <option value="very_active">Extra active</option>
                  </FieldSelect>
                </FormField>

                <FormField htmlFor="st-goal" label="Fitness goal" className="sm:col-span-2">
                  <FieldSelect
                    id="st-goal"
                    leftIcon={<Target className="w-4 h-4" />}
                    value={draftProfile.goal}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, goal: e.target.value as FitnessGoal })
                    }
                  >
                    <option value="weight_loss">Weight loss</option>
                    <option value="maintenance">Weight maintenance</option>
                    <option value="weight_gain">Weight gain</option>
                    <option value="muscle_building">Muscle building</option>
                    <option value="general_fitness">General fitness</option>
                  </FieldSelect>
                </FormField>
              </div>

              <div className="pt-1">
                <SubmitButton
                  loading={savingProfile}
                  saved={savedProfile}
                  savedLabel="Profile saved & recalculated"
                  icon={<Sparkles className="w-4 h-4" />}
                  fullWidth
                >
                  Save & recalculate suggested targets
                </SubmitButton>
              </div>
            </form>
          </FormCard>

          <FormCard
            tone="emerald"
            icon={<Target className="w-5 h-5" />}
            title="Custom daily nutrition & activity targets"
            description="Fine-tune your daily calorie, macro, water, and step goals manually."
          >
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                saveProfileAndGoals(false);
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField htmlFor="st-cal" label="Calories">
                  <FieldInput
                    id="st-cal"
                    type="number"
                    inputMode="numeric"
                    min={1200}
                    leftIcon={<Flame className="w-4 h-4" />}
                    unit="kcal"
                    value={draftGoals.calorieTarget}
                    onChange={(e) =>
                      setDraftGoals({ ...draftGoals, calorieTarget: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField htmlFor="st-prot" label="Protein">
                  <FieldInput
                    id="st-prot"
                    type="number"
                    inputMode="numeric"
                    unit="g"
                    value={draftGoals.proteinGrams}
                    onChange={(e) =>
                      setDraftGoals({ ...draftGoals, proteinGrams: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField htmlFor="st-carbs" label="Carbs">
                  <FieldInput
                    id="st-carbs"
                    type="number"
                    inputMode="numeric"
                    unit="g"
                    value={draftGoals.carbsGrams}
                    onChange={(e) =>
                      setDraftGoals({ ...draftGoals, carbsGrams: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField htmlFor="st-fat" label="Fat">
                  <FieldInput
                    id="st-fat"
                    type="number"
                    inputMode="numeric"
                    unit="g"
                    value={draftGoals.fatGrams}
                    onChange={(e) =>
                      setDraftGoals({ ...draftGoals, fatGrams: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField htmlFor="st-water" label="Water">
                  <FieldInput
                    id="st-water"
                    type="number"
                    inputMode="numeric"
                    step={100}
                    leftIcon={<Droplets className="w-4 h-4" />}
                    unit="ml"
                    value={draftGoals.waterMl}
                    onChange={(e) =>
                      setDraftGoals({ ...draftGoals, waterMl: Number(e.target.value) })
                    }
                  />
                </FormField>

                <FormField htmlFor="st-steps" label="Daily steps">
                  <FieldInput
                    id="st-steps"
                    type="number"
                    inputMode="numeric"
                    step={500}
                    leftIcon={<Footprints className="w-4 h-4" />}
                    unit="steps"
                    value={draftGoals.stepGoal}
                    onChange={(e) =>
                      setDraftGoals({ ...draftGoals, stepGoal: Number(e.target.value) })
                    }
                  />
                </FormField>
              </div>

              <div className="pt-1">
                <SubmitButton
                  loading={savingGoals}
                  saved={savedGoals}
                  savedLabel="Targets saved!"
                  icon={<Save className="w-4 h-4" />}
                  fullWidth
                >
                  Save custom targets
                </SubmitButton>
              </div>
            </form>
          </FormCard>
        </div>
      )}

      {tab === 'appearance' && (
        <FormCard
          tone="teal"
          icon={<Palette className="w-5 h-5" />}
          title="Appearance & localization"
          description="Personalize branding, language, accent colors, text size, and daily messages."
          className="max-w-2xl"
        >
          <div className="space-y-5">
            <form onSubmit={handleApplyBrand} className="space-y-2">
              <FormField
                htmlFor="st-brand"
                label="Configurable product name"
                hint="Updates the header title and exported PDF report branding."
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex-1">
                    <FieldInput
                      id="st-brand"
                      leftIcon={<Sparkles className="w-4 h-4" />}
                      value={draftProductName}
                      onChange={(e) => setDraftProductName(e.target.value)}
                    />
                  </div>
                  <SubmitButton
                    saved={savedBrand}
                    savedLabel="Applied!"
                    fullWidthMobile={true}
                  >
                    Apply
                  </SubmitButton>
                </div>
              </FormField>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField htmlFor="st-lang" label={t.settings.languageLabel}>
                <FieldSelect
                  id="st-lang"
                  leftIcon={<Globe className="w-4 h-4" />}
                  value={preferences.language}
                  onChange={(e) => updatePrefs({ language: e.target.value as Language })}
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </FieldSelect>
              </FormField>

              <FormField htmlFor="st-theme" label={t.settings.themeLabel}>
                <FieldSelect
                  id="st-theme"
                  leftIcon={<Sun className="w-4 h-4" />}
                  value={preferences.theme}
                  onChange={(e) => updatePrefs({ theme: e.target.value as ThemeMode })}
                >
                  <option value="system">System default</option>
                  <option value="light">Light theme</option>
                  <option value="dark">Dark theme</option>
                </FieldSelect>
              </FormField>
            </div>

            <FormField label={t.settings.accentLabel}>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['emerald', '#0d9468', 'Emerald'],
                    ['ocean', '#0284c7', 'Ocean'],
                    ['indigo', '#4f46e5', 'Indigo'],
                    ['amber', '#d97706', 'Amber'],
                    ['rose', '#e11d48', 'Rose'],
                  ] as Array<[AccentTheme, string, string]>
                ).map(([key, hex, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => updatePrefs({ accent: key })}
                    className={`flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                      preferences.accent === key
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] shadow-sm'
                        : 'border-[var(--border-strong)]/70 bg-[var(--bg-surface-solid)] dark:bg-slate-900/60 text-[var(--text-secondary)] hover:border-[var(--accent)]/50'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full ring-2 ring-white/50 dark:ring-black/30"
                      style={{ backgroundColor: hex }}
                    />
                    {label}
                  </button>
                ))}
              </div>
            </FormField>

            <FormField
              htmlFor="st-font-scale"
              label={t.settings.fontSizeLabel}
              badge={`${Math.round(preferences.fontScale * 100)}%`}
            >
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface-solid)]/70 dark:bg-slate-900/60 px-3.5 py-3">
                <input
                  id="st-font-scale"
                  type="range"
                  min={0.9}
                  max={1.15}
                  step={0.05}
                  value={preferences.fontScale}
                  onChange={(e) => updatePrefs({ fontScale: Number(e.target.value) })}
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono-num text-[var(--text-muted)] mt-1">
                  <span>90%</span>
                  <span>100%</span>
                  <span>115%</span>
                </div>
              </div>
            </FormField>

            <FormSection title="Daily encouragement" className="pt-2 border-t border-[var(--border-color)]">
              <div className="space-y-2.5">
                <FormToggle
                  checked={preferences.motivationalEnabled}
                  onChange={(checked) => updatePrefs({ motivationalEnabled: checked })}
                  label="Show daily motivational quotes"
                  description="Displays a gentle wellness prompt on your dashboard."
                />
                <FormToggle
                  checked={preferences.festivalMessagesEnabled}
                  onChange={(checked) => updatePrefs({ festivalMessagesEnabled: checked })}
                  label="Show friendly festival messages"
                  description="Optional seasonal greetings inside the app."
                />
              </div>
            </FormSection>
          </div>
        </FormCard>
      )}

      {tab === 'reminders' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <FormCard
            tone="indigo"
            icon={<Clock className="w-5 h-5" />}
            title={t.settings.routineSection}
            description="Set your daily rhythm for smart meal and workout nudges."
            badge={
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bell className="w-3 h-3" />
                {notifSettings.browserPermission === 'granted' ? 'Alerts On' : 'Enable Alerts'}
              </button>
            }
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField htmlFor="rt-wake" label="Wake-up time">
                  <FieldInput
                    id="rt-wake"
                    type="time"
                    leftIcon={<Clock className="w-4 h-4" />}
                    value={preferences.routine.wakeTime}
                    onChange={(e) =>
                      updatePrefs({ routine: { ...preferences.routine, wakeTime: e.target.value } })
                    }
                  />
                </FormField>
                <FormField htmlFor="rt-sleep" label="Sleep time">
                  <FieldInput
                    id="rt-sleep"
                    type="time"
                    leftIcon={<Clock className="w-4 h-4" />}
                    value={preferences.routine.sleepTime}
                    onChange={(e) =>
                      updatePrefs({ routine: { ...preferences.routine, sleepTime: e.target.value } })
                    }
                  />
                </FormField>
                <FormField htmlFor="rt-breakfast" label="Breakfast">
                  <FieldInput
                    id="rt-breakfast"
                    type="time"
                    leftIcon={<Clock className="w-4 h-4" />}
                    value={preferences.routine.breakfastTime}
                    onChange={(e) =>
                      updatePrefs({
                        routine: { ...preferences.routine, breakfastTime: e.target.value },
                      })
                    }
                  />
                </FormField>
                <FormField htmlFor="rt-lunch" label="Lunch">
                  <FieldInput
                    id="rt-lunch"
                    type="time"
                    leftIcon={<Clock className="w-4 h-4" />}
                    value={preferences.routine.lunchTime}
                    onChange={(e) =>
                      updatePrefs({ routine: { ...preferences.routine, lunchTime: e.target.value } })
                    }
                  />
                </FormField>
                <FormField htmlFor="rt-dinner" label="Dinner">
                  <FieldInput
                    id="rt-dinner"
                    type="time"
                    leftIcon={<Clock className="w-4 h-4" />}
                    value={preferences.routine.dinnerTime}
                    onChange={(e) =>
                      updatePrefs({
                        routine: { ...preferences.routine, dinnerTime: e.target.value },
                      })
                    }
                  />
                </FormField>
                <FormField htmlFor="rt-workout" label="Workout">
                  <FieldInput
                    id="rt-workout"
                    type="time"
                    leftIcon={<Clock className="w-4 h-4" />}
                    value={preferences.routine.workoutTime}
                    onChange={(e) =>
                      updatePrefs({
                        routine: { ...preferences.routine, workoutTime: e.target.value },
                      })
                    }
                  />
                </FormField>
              </div>
              <FormAlert variant="info">
                Time zone: <strong>{notifSettings.timezone}</strong> · Quiet hours:{' '}
                {notifSettings.quietStart}–{notifSettings.quietEnd}. Email reminders and background
                Web Push require a deployed SMTP/Push server worker.
              </FormAlert>
            </div>
          </FormCard>

          <FormCard
            tone="violet"
            icon={<Bell className="w-5 h-5" />}
            title="Individual reminder toggles"
            description="Switch specific notifications on or off and adjust their time."
          >
            <div className="space-y-2.5">
              {reminders.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between gap-3 p-2.5 rounded-2xl border transition-all ${
                    r.enabled
                      ? 'bg-[var(--accent-soft)]/35 border-[var(--accent)]/30'
                      : 'bg-[var(--bg-surface-solid)]/60 dark:bg-slate-900/50 border-[var(--border-color)]'
                  }`}
                >
                  <button
                    type="button"
                    role="switch"
                    aria-checked={r.enabled}
                    onClick={() => db.reminderSchedules.put({ ...r, enabled: !r.enabled })}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
                        r.enabled
                          ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          r.enabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </span>
                    <span className="truncate text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                      {r.label}
                    </span>
                  </button>
                  <input
                    type="time"
                    value={r.time}
                    aria-label={`${r.label} time`}
                    onChange={(e) => db.reminderSchedules.put({ ...r, time: e.target.value })}
                    className="min-h-[38px] rounded-xl border border-[var(--border-strong)]/80 bg-[var(--bg-surface-solid)] dark:bg-slate-900/80 px-2.5 py-1 text-xs font-mono-num text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
                  />
                </div>
              ))}
            </div>
            {notifHistory.length > 0 && (
              <div className="mt-4 pt-3 border-t border-[var(--border-color)]">
                <div className="text-[11px] font-semibold text-[var(--text-muted)] mb-1.5">
                  Recent notification log
                </div>
                <div className="space-y-1">
                  {notifHistory
                    .slice(-3)
                    .reverse()
                    .map((h) => (
                      <div key={h.id} className="text-[11px] text-[var(--text-secondary)]">
                        · {h.title}{' '}
                        <span className="font-mono-num text-[var(--text-muted)]">
                          ({h.timestamp.slice(0, 10)})
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </FormCard>
        </div>
      )}

      {tab === 'privacy' && (
        <div className="space-y-5">
          {backupError && <FormAlert variant="error">{backupError}</FormAlert>}
          {backupSuccess && <FormAlert variant="success">{backupSuccess}</FormAlert>}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <FormCard
              tone="sky"
              icon={<Download className="w-5 h-5" />}
              title="Exports & reports"
              description="Export your local records anytime in standard portable formats."
            >
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2.5">
                  <Button variant="outline" size="md" onClick={handleExportJson}>
                    <Download className="w-4 h-4" /> {t.settings.exportJson}
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => exportFoodDiaryCSV(foodLogs)}
                  >
                    <FileDown className="w-4 h-4" /> {t.settings.exportCsv}
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() =>
                      generateHealthPDFReport({
                        productName: preferences.productName,
                        profile,
                        goals,
                        foodLogs,
                        waterLogs,
                        stepLogs,
                        exerciseLogs,
                        weightLogs,
                        measurements,
                        rangeLabel: 'All Recorded History',
                      })
                    }
                  >
                    <FileDown className="w-4 h-4" /> {t.settings.exportPdf}
                  </Button>
                  <a
                    href="/health-tracker-100-qa.pdf"
                    download="Health-Tracker-100-QA-Review.pdf"
                    className="inline-flex items-center gap-2 rounded-xl font-medium transition-all duration-200 whitespace-nowrap shrink-0 px-4 py-2 text-sm min-h-[40px] bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/60 cursor-pointer"
                  >
                    <FileDown className="w-4 h-4" /> 100 Q&amp;A Review (PDF)
                  </a>
                </div>
                <div className="pt-3 border-t border-[var(--border-color)]">
                  <input
                    ref={restoreInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => handleRestorePlain(e.target.files?.[0])}
                  />
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => restoreInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4" /> Import plain JSON backup
                  </Button>
                </div>
              </div>
            </FormCard>

            <FormCard
              tone="emerald"
              icon={<Lock className="w-5 h-5" />}
              title="AES-256-GCM encrypted backup"
              description="Encrypted locally in your browser with PBKDF2-SHA256. Your passphrase is never sent or stored."
            >
              <div className="space-y-4">
                <form onSubmit={handleExportEncrypted} className="space-y-2.5">
                  <FormField
                    htmlFor="st-enc-pass"
                    label="Create encrypted backup"
                    hint="Minimum 8 characters. Keep it safe to restore later."
                  >
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="flex-1">
                        <FieldInput
                          id="st-enc-pass"
                          type="password"
                          leftIcon={<Lock className="w-4 h-4" />}
                          placeholder="New passphrase (8+ chars)"
                          value={passphrase}
                          onChange={(e) => {
                            setPassphrase(e.target.value);
                            setBackupError(null);
                          }}
                        />
                      </div>
                      <SubmitButton
                        loading={encrypting}
                        loadingLabel="Encrypting…"
                        icon={<Download className="w-4 h-4" />}
                      >
                        Encrypt & download
                      </SubmitButton>
                    </div>
                  </FormField>
                </form>

                <div className="pt-3 border-t border-[var(--border-color)] space-y-2.5">
                  <input
                    ref={encRestoreInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => handleRestoreEncrypted(e.target.files?.[0])}
                  />
                  <FormField htmlFor="st-dec-pass" label="Restore encrypted backup">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="flex-1">
                        <FieldInput
                          id="st-dec-pass"
                          type="password"
                          leftIcon={<KeyRound className="w-4 h-4" />}
                          placeholder="Passphrase to restore"
                          value={restorePassphrase}
                          onChange={(e) => {
                            setRestorePassphrase(e.target.value);
                            setBackupError(null);
                          }}
                        />
                      </div>
                      <SubmitButton
                        type="button"
                        variant="secondary"
                        loading={decrypting}
                        loadingLabel="Decrypting…"
                        icon={<Upload className="w-4 h-4" />}
                        onClick={() => encRestoreInputRef.current?.click()}
                      >
                        Decrypt & restore
                      </SubmitButton>
                    </div>
                  </FormField>
                </div>
              </div>
            </FormCard>
          </div>

          <FormCard
            tone="slate"
            icon={<ShieldCheck className="w-5 h-5" />}
            title="Transparency, consent & policies"
            description="Review how local storage, optional features, and data deletion work."
          >
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setPolicyModal('privacy')}>
                  Privacy policy
                </Button>
                <Button size="sm" variant="outline" onClick={() => setPolicyModal('terms')}>
                  Terms & disclaimers
                </Button>
                <Button size="sm" variant="outline" onClick={() => setPolicyModal('security')}>
                  API & cloud sync notes
                </Button>
              </div>

              <FormToggle
                checked={preferences.aiConsentGranted}
                onChange={(checked) => updatePrefs({ aiConsentGranted: checked })}
                label="Allow food photo estimation & anonymized AI coach"
                description="Only sends data when you explicitly trigger these features."
              />

              <div className="pt-3 border-t border-[var(--border-color)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <p className="text-xs text-[var(--text-muted)]">
                  Local-only records do not automatically appear on another device unless you
                  restore a backup.
                </p>
                <Button size="sm" variant="danger" onClick={() => setConfirmDeleteOpen(true)}>
                  <Trash2 className="w-3.5 h-3.5" /> {t.settings.deleteAll}
                </Button>
              </div>
            </div>
          </FormCard>
        </div>
      )}

      <Modal
        open={policyModal !== null}
        onClose={() => setPolicyModal(null)}
        title={
          policyModal === 'privacy'
            ? 'Privacy Policy'
            : policyModal === 'terms'
              ? 'Terms & Medical Disclaimer'
              : 'API & Optional Cloud Transparency'
        }
      >
        <div className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
          {policyModal === 'privacy' && (
            <>
              <p>
                <strong>Local-first storage:</strong> All food logs, water logs, steps, workouts,
                weights, and body measurements are stored inside your browser's IndexedDB database.
                No account is required.
              </p>
              <p>
                <strong>Third-party processing:</strong> Only two optional features contact the
                server: (1) Barcode lookup sends digits to Open Food Facts, and (2) Food Photo
                Estimation / AI Coach send data strictly after explicit consent with stateless
                server handling.
              </p>
              <p>
                <strong>No ad tracking:</strong> Health records are never shared with advertising
                networks or sold.
              </p>
            </>
          )}
          {policyModal === 'terms' && (
            <>
              <p>
                <strong>Not medical advice:</strong> Calorie targets, BMI, BMR, TDEE, nutrition
                tables, transformation predictions, and tracking scores are informational
                approximations. Consult a qualified clinician before making major dietary changes.
              </p>
              <p>
                <strong>Food data accuracy:</strong> Reference values come from approximate
                published composition tables (IFCT 2017 / USDA FoodData Central) and Open Food
                Facts. Always verify packaged labels and home-cooked recipes.
              </p>
            </>
          )}
          {policyModal === 'security' && (
            <>
              <p>
                <strong>Optional cloud sync:</strong> A production PostgreSQL/Supabase schema with
                Row Level Security (RLS) is documented in <code>docs/supabase_schema.sql</code> for
                self-hosted optional encrypted backup sync. Client-side AES-256-GCM encryption runs
                locally before any export.
              </p>
              <p>
                <strong>Security reporting:</strong> Report issues privately to the configured
                operator contact. No software system can guarantee absolute immunity from all
                threats.
              </p>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Delete all local records?"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-[var(--text-secondary)]">
          This permanently clears all food, water, step, exercise, weight, measurement, recipe, and
          history records from this browser. Export a backup first if you want to keep a copy.
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="ghost" onClick={() => setConfirmDeleteOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteAll}>
            Yes, delete all
          </Button>
        </div>
      </Modal>
    </div>
  );
};
