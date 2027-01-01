import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_PREFERENCES,
  DEFAULT_PROFILE,
  DEFAULT_REMINDERS,
  createDefaultGoals,
  db,
  ensureDatabaseInitialized,
} from './db/database';
import { DEFAULT_BRAND } from './config/brand';
import { TRANSLATIONS } from './i18n/translations';
import { useThemeSync } from './hooks/useTheme';
import { getTodayISO } from './lib/utils';
import { type NavSection } from './types/health';
import { AppShell } from './components/layout/AppShell';
import { OnboardingView } from './components/OnboardingView';
import { DashboardView } from './components/DashboardView';
import { FoodDiaryView } from './components/FoodDiaryView';
import { NutritionView } from './components/NutritionView';
import { WaterView } from './components/WaterView';
import { ActivityView } from './components/ActivityView';
import { StepsView } from './components/StepsView';
import { WeightView } from './components/WeightView';
import { MeasurementsView } from './components/MeasurementsView';
import { AnalyticsView } from './components/AnalyticsView';
import { CoachView } from './components/CoachView';
import { AchievementsView } from './components/AchievementsView';
import { CalendarView } from './components/CalendarView';
import { SettingsView } from './components/SettingsView';
import { QuickAddDrawer } from './components/modals/QuickAddDrawer';
import { Toast } from './components/ui/Primitives';

const BodySimulatorView = React.lazy(() =>
  import('./components/BodySimulatorView').then((m) => ({ default: m.BodySimulatorView }))
);

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    ensureDatabaseInitialized()
      .then(() => setDbReady(true))
      .catch((err) => setDbError(err instanceof Error ? err.message : 'Unable to open local database.'));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  const profile = useLiveQuery(() => db.userProfiles.get('default'), [], DEFAULT_PROFILE) ?? DEFAULT_PROFILE;
  const preferences = useLiveQuery(() => db.userPreferences.get('default'), [], DEFAULT_PREFERENCES) ?? DEFAULT_PREFERENCES;
  const goals = useLiveQuery(() => db.nutritionGoals.get('default'), [], createDefaultGoals(DEFAULT_PROFILE)) ?? createDefaultGoals(DEFAULT_PROFILE);
  const foods = useLiveQuery(() => db.foodItems.toArray(), [], []) ?? [];
  const foodLogs = useLiveQuery(() => db.foodDiary.toArray(), [], []) ?? [];
  const favourites = useLiveQuery(() => db.favouriteFoods.toArray(), [], []) ?? [];
  const waterLogs = useLiveQuery(() => db.waterLogs.toArray(), [], []) ?? [];
  const stepLogs = useLiveQuery(() => db.stepLogs.toArray(), [], []) ?? [];
  const exerciseLogs = useLiveQuery(() => db.exerciseLogs.toArray(), [], []) ?? [];
  const weightLogs = useLiveQuery(() => db.weightLogs.toArray(), [], []) ?? [];
  const measurements = useLiveQuery(() => db.bodyMeasurements.toArray(), [], []) ?? [];
  const reminders = useLiveQuery(() => db.reminderSchedules.toArray(), [], DEFAULT_REMINDERS) ?? DEFAULT_REMINDERS;
  const notifSettings = useLiveQuery(() => db.notificationSettings.get('default'), [], DEFAULT_NOTIFICATION_SETTINGS) ?? DEFAULT_NOTIFICATION_SETTINGS;
  const notifHistory = useLiveQuery(() => db.notificationHistory.toArray(), [], []) ?? [];

  useThemeSync(preferences.theme, preferences.accent, preferences.fontScale);

  const t = TRANSLATIONS[preferences.language] ?? TRANSLATIONS.en;
  const productName = preferences.productName || DEFAULT_BRAND.name;

  useEffect(() => {
    document.title = `${productName} — ${DEFAULT_BRAND.tagline}`;
  }, [productName]);

  const handleGrantAiConsent = useCallback(async () => {
    const now = new Date().toISOString();
    await db.userPreferences.put({ ...preferences, aiConsentGranted: true, updatedAt: now });
    await db.userConsent.put({
      id: 'default',
      localStorageAccepted: true,
      aiFoodAnalysisConsent: true,
      aiCoachConsent: true,
      cloudBackupConsent: false,
      acceptedAt: now,
    });
    showToast('AI analysis consent saved');
  }, [preferences, showToast]);

  if (dbError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="max-w-md rounded-xl border border-rose-300 bg-[var(--bg-surface)] p-6 space-y-2">
          <h1 className="text-base font-semibold">Local storage unavailable</h1>
          <p className="text-xs text-[var(--text-secondary)]">{dbError}</p>
          <p className="text-xs text-[var(--text-muted)]">Ensure IndexedDB is enabled in your browser privacy settings.</p>
        </div>
      </div>
    );
  }

  if (!dbReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-muted)] text-sm">
        {t.common.loading}
      </div>
    );
  }

  if (!profile.onboardingCompleted) {
    return (
      <OnboardingView
        productName={productName}
        tagline={DEFAULT_BRAND.tagline}
        initialProfile={profile}
        onComplete={() => {
          setActiveSection('dashboard');
          showToast('Profile saved — welcome to your health journey!');
        }}
      />
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <DashboardView
            profile={profile}
            goals={goals}
            preferences={preferences}
            selectedDate={selectedDate}
            foodLogs={foodLogs}
            waterLogs={waterLogs}
            stepLogs={stepLogs}
            exerciseLogs={exerciseLogs}
            weightLogs={weightLogs}
            measurements={measurements}
            t={t}
            onNavigate={setActiveSection}
            onFeedback={showToast}
          />
        );
      case 'body_3d':
        return (
          <Suspense
            fallback={
              <div className="rounded-3xl bg-slate-950 border border-emerald-500/25 h-96 flex items-center justify-center text-sm text-emerald-200/80">
                Loading 3D Wellness Core…
              </div>
            }
          >
            <BodySimulatorView
              profile={profile}
              weightLogs={weightLogs}
              measurements={measurements}
              onFeedback={showToast}
            />
          </Suspense>
        );
      case 'food_diary':
        return (
          <FoodDiaryView
            selectedDate={selectedDate}
            goals={goals}
            foods={foods}
            diaryEntries={foodLogs}
            favourites={favourites}
            aiConsentGranted={preferences.aiConsentGranted}
            onGrantAiConsent={handleGrantAiConsent}
            t={t}
            onFeedback={showToast}
          />
        );
      case 'nutrition':
        return <NutritionView selectedDate={selectedDate} goals={goals} foodLogs={foodLogs} />;
      case 'water':
        return <WaterView selectedDate={selectedDate} goals={goals} waterLogs={waterLogs} onFeedback={showToast} />;
      case 'activity':
        return (
          <ActivityView
            selectedDate={selectedDate}
            profile={profile}
            goals={goals}
            exerciseLogs={exerciseLogs}
            onFeedback={showToast}
          />
        );
      case 'steps':
        return (
          <StepsView
            selectedDate={selectedDate}
            profile={profile}
            goals={goals}
            stepLogs={stepLogs}
            onFeedback={showToast}
          />
        );
      case 'weight':
        return <WeightView profile={profile} weightLogs={weightLogs} onFeedback={showToast} />;
      case 'measurements':
        return <MeasurementsView measurements={measurements} onFeedback={showToast} />;
      case 'analytics':
        return (
          <AnalyticsView
            productName={productName}
            profile={profile}
            goals={goals}
            foodLogs={foodLogs}
            waterLogs={waterLogs}
            stepLogs={stepLogs}
            exerciseLogs={exerciseLogs}
            weightLogs={weightLogs}
            measurements={measurements}
            onFeedback={showToast}
          />
        );
      case 'coach':
        return (
          <CoachView
            profile={profile}
            goals={goals}
            preferences={preferences}
            foodLogs={foodLogs}
            waterLogs={waterLogs}
            stepLogs={stepLogs}
            exerciseLogs={exerciseLogs}
            weightLogs={weightLogs}
            onGrantAiConsent={handleGrantAiConsent}
          />
        );
      case 'achievements':
        return (
          <AchievementsView
            profile={profile}
            goals={goals}
            preferences={preferences}
            foodLogs={foodLogs}
            waterLogs={waterLogs}
            stepLogs={stepLogs}
            exerciseLogs={exerciseLogs}
            weightLogs={weightLogs}
          />
        );
      case 'calendar':
        return (
          <CalendarView
            foodLogs={foodLogs}
            waterLogs={waterLogs}
            stepLogs={stepLogs}
            exerciseLogs={exerciseLogs}
            weightLogs={weightLogs}
            onSelectDate={(date, target) => {
              setSelectedDate(date);
              setActiveSection(target);
            }}
          />
        );
      case 'settings':
        return (
          <SettingsView
            profile={profile}
            goals={goals}
            preferences={preferences}
            reminders={reminders}
            notifSettings={notifSettings}
            notifHistory={notifHistory}
            foodLogs={foodLogs}
            waterLogs={waterLogs}
            stepLogs={stepLogs}
            exerciseLogs={exerciseLogs}
            weightLogs={weightLogs}
            measurements={measurements}
            t={t}
            onFeedback={showToast}
          />
        );
    }
  };

  return (
    <AppShell
      productName={productName}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      selectedDate={selectedDate}
      onChangeDate={setSelectedDate}
      onOpenQuickAdd={() => setQuickAddOpen(true)}
      t={t}
    >
      <div key={activeSection} className="section-enter-3d">
        {renderSection()}
      </div>

      <QuickAddDrawer
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        selectedDate={selectedDate}
        currentWeightKg={profile.currentWeightKg}
        heightCm={profile.heightCm}
        onNavigate={setActiveSection}
        onFeedback={showToast}
      />

      <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </AppShell>
  );
}
