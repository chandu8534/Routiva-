import Dexie, { type Table } from 'dexie';
import { DEFAULT_BRAND } from '../config/brand';
import { REFERENCE_FOODS } from '../data/foods';
import { calculateSuggestedTargets } from '../lib/calculations';
import {
  type AchievementRecord,
  type BodyMeasurementLog,
  type ExerciseLog,
  type FavouriteFood,
  type FoodDiaryEntry,
  type FoodItem,
  type NotificationHistoryItem,
  type NotificationSettings,
  type NutritionGoals,
  type Recipe,
  type ReminderSchedule,
  type StepLog,
  type UserConsent,
  type UserPreferences,
  type UserProfile,
  type WaterLog,
  type WeightLog,
} from '../types/health';

export class HealthTrackerDB extends Dexie {
  userProfiles!: Table<UserProfile, string>;
  nutritionGoals!: Table<NutritionGoals, string>;
  userPreferences!: Table<UserPreferences, string>;
  foodItems!: Table<FoodItem, string>;
  foodDiary!: Table<FoodDiaryEntry, number>;
  recipes!: Table<Recipe, number>;
  favouriteFoods!: Table<FavouriteFood, string>;
  waterLogs!: Table<WaterLog, number>;
  stepLogs!: Table<StepLog, number>;
  exerciseLogs!: Table<ExerciseLog, number>;
  weightLogs!: Table<WeightLog, number>;
  bodyMeasurements!: Table<BodyMeasurementLog, number>;
  achievements!: Table<AchievementRecord, string>;
  notificationSettings!: Table<NotificationSettings, string>;
  notificationHistory!: Table<NotificationHistoryItem, number>;
  reminderSchedules!: Table<ReminderSchedule, string>;
  userConsent!: Table<UserConsent, string>;

  constructor() {
    super('HealthTrackerLocalDB');
    this.version(1).stores({
      userProfiles: 'id',
      nutritionGoals: 'id',
      userPreferences: 'id',
      foodItems: 'id, name, cuisine, category, barcode, verificationStatus',
      foodDiary: '++id, date, mealCategory, foodId, [date+mealCategory]',
      recipes: '++id, name',
      favouriteFoods: 'foodId, addedAt',
      waterLogs: '++id, date, timestamp',
      stepLogs: '++id, date, timestamp',
      exerciseLogs: '++id, date, type, timestamp',
      weightLogs: '++id, date, timestamp',
      bodyMeasurements: '++id, date, timestamp',
      achievements: 'id, unlockedAt',
      notificationSettings: 'id',
      notificationHistory: '++id, timestamp, read',
      reminderSchedules: 'id, key, enabled',
      userConsent: 'id',
    });
  }
}

export const db = new HealthTrackerDB();

export const DEFAULT_PROFILE: UserProfile = {
  id: 'default',
  name: '',
  age: 28,
  gender: 'other',
  heightCm: 170,
  startingWeightKg: 72,
  currentWeightKg: 72,
  targetWeightKg: 66,
  activityLevel: 'moderate',
  goal: 'weight_loss',
  onboardingCompleted: false,
  updatedAt: new Date().toISOString(),
};

export function createDefaultGoals(profile: UserProfile): NutritionGoals {
  const s = calculateSuggestedTargets({
    weightKg: profile.currentWeightKg,
    heightCm: profile.heightCm,
    age: profile.age,
    gender: profile.gender,
    activityLevel: profile.activityLevel,
    goal: profile.goal,
  });
  return {
    id: 'default',
    calorieTarget: s.calorieTarget,
    proteinGrams: s.proteinGrams,
    carbsGrams: s.carbsGrams,
    fatGrams: s.fatGrams,
    fiberGrams: s.fiberGrams,
    sugarLimitGrams: s.sugarLimitGrams,
    waterMl: s.waterMl,
    stepGoal: s.stepGoal,
    weeklyExerciseMinutes: s.weeklyExerciseMinutes,
    customOverride: false,
    updatedAt: new Date().toISOString(),
  };
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  id: 'default',
  productName: DEFAULT_BRAND.name,
  language: 'en',
  theme: 'system',
  accent: 'emerald',
  fontScale: 1,
  dashboardLayout: 'balanced',
  motivationalEnabled: true,
  festivalMessagesEnabled: true,
  aiConsentGranted: false,
  routine: {
    wakeTime: '06:30',
    breakfastTime: '08:30',
    lunchTime: '13:00',
    dinnerTime: '20:00',
    workoutTime: '18:00',
    sleepTime: '22:30',
    scheduleType: 'standard',
  },
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_REMINDERS: ReminderSchedule[] = [
  { id: 'rem-morning', key: 'morning', label: 'Morning health summary', enabled: true, time: '07:00', soundEnabled: true, soundType: 'soft' },
  { id: 'rem-water', key: 'water', label: 'Hydration reminder', enabled: true, time: '09:00', intervalMinutes: 120, soundEnabled: true, soundType: 'chime' },
  { id: 'rem-nutrition', key: 'nutrition', label: 'Meal logging check-in', enabled: true, time: '13:15', soundEnabled: false, soundType: 'soft' },
  { id: 'rem-steps', key: 'steps', label: 'Step goal reminder', enabled: true, time: '16:30', soundEnabled: true, soundType: 'bell' },
  { id: 'rem-workout', key: 'workout', label: 'Workout reminder', enabled: true, time: '17:45', soundEnabled: true, soundType: 'bell' },
  { id: 'rem-weight', key: 'weight', label: 'Weight entry reminder', enabled: false, time: '07:15', soundEnabled: false, soundType: 'soft' },
  { id: 'rem-walk', key: 'walk', label: 'Evening walk reminder', enabled: false, time: '19:30', soundEnabled: true, soundType: 'chime' },
  { id: 'rem-bedtime', key: 'bedtime', label: 'Bedtime health summary', enabled: true, time: '22:00', soundEnabled: false, soundType: 'soft' },
  { id: 'rem-streak', key: 'streak_recovery', label: '2-day streak recovery', enabled: true, time: '10:00', soundEnabled: false, soundType: 'soft' },
];

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  id: 'default',
  browserPermission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  quietHoursEnabled: true,
  quietStart: '22:30',
  quietEnd: '06:30',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  emailRemindersEnabled: false,
  emailAddress: '',
  weeklyReportEnabled: false,
  monthlyReportEnabled: false,
  lowProteinAlert: true,
  hydrationAlert: true,
  stepAlert: true,
  calorieAlert: true,
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_CONSENT: UserConsent = {
  id: 'default',
  localStorageAccepted: true,
  aiFoodAnalysisConsent: false,
  aiCoachConsent: false,
  cloudBackupConsent: false,
  acceptedAt: new Date().toISOString(),
};

let initPromise: Promise<void> | null = null;

export function ensureDatabaseInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await db.open();
      const existingProfile = await db.userProfiles.get('default');
      if (!existingProfile) {
        await db.userProfiles.put(DEFAULT_PROFILE);
      }
      const existingGoals = await db.nutritionGoals.get('default');
      if (!existingGoals) {
        await db.nutritionGoals.put(createDefaultGoals(existingProfile ?? DEFAULT_PROFILE));
      }
      const existingPrefs = await db.userPreferences.get('default');
      if (!existingPrefs) {
        await db.userPreferences.put(DEFAULT_PREFERENCES);
      }
      const existingNotif = await db.notificationSettings.get('default');
      if (!existingNotif) {
        await db.notificationSettings.put(DEFAULT_NOTIFICATION_SETTINGS);
      }
      const existingConsent = await db.userConsent.get('default');
      if (!existingConsent) {
        await db.userConsent.put(DEFAULT_CONSENT);
      }
      const reminderCount = await db.reminderSchedules.count();
      if (reminderCount === 0) {
        await db.reminderSchedules.bulkPut(DEFAULT_REMINDERS);
      }
      // Seed reference foods cleanly without overwriting user custom foods
      const existingFoodCount = await db.foodItems.count();
      if (existingFoodCount === 0) {
        await db.foodItems.bulkPut(REFERENCE_FOODS);
      } else {
        // Upsert only missing reference items on upgrades
        const existingIds = new Set(await db.foodItems.toCollection().primaryKeys());
        const missing = REFERENCE_FOODS.filter((f) => !existingIds.has(f.id));
        if (missing.length > 0) await db.foodItems.bulkPut(missing);
      }
    })();
  }
  return initPromise;
}

export async function exportAllLocalData() {
  const [
    userProfiles,
    nutritionGoals,
    userPreferences,
    foodItems,
    foodDiary,
    recipes,
    favouriteFoods,
    waterLogs,
    stepLogs,
    exerciseLogs,
    weightLogs,
    bodyMeasurements,
    achievements,
    notificationSettings,
    notificationHistory,
    reminderSchedules,
    userConsent,
  ] = await Promise.all([
    db.userProfiles.toArray(),
    db.nutritionGoals.toArray(),
    db.userPreferences.toArray(),
    db.foodItems.filter((f) => f.cuisine === 'custom' || f.cuisine === 'recipe' || f.cuisine === 'packaged').toArray(),
    db.foodDiary.toArray(),
    db.recipes.toArray(),
    db.favouriteFoods.toArray(),
    db.waterLogs.toArray(),
    db.stepLogs.toArray(),
    db.exerciseLogs.toArray(),
    db.weightLogs.toArray(),
    db.bodyMeasurements.toArray(),
    db.achievements.toArray(),
    db.notificationSettings.toArray(),
    db.notificationHistory.toArray(),
    db.reminderSchedules.toArray(),
    db.userConsent.toArray(),
  ]);

  return {
    exportFormat: 'health-tracker-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      userProfiles,
      nutritionGoals,
      userPreferences,
      customFoodItems: foodItems,
      foodDiary,
      recipes,
      favouriteFoods,
      waterLogs,
      stepLogs,
      exerciseLogs,
      weightLogs,
      bodyMeasurements,
      achievements,
      notificationSettings,
      notificationHistory,
      reminderSchedules,
      userConsent,
    },
  };
}

export async function restoreLocalData(payload: Record<string, unknown>) {
  const data = (payload as { data?: Record<string, unknown> }).data;
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid backup structure: missing data object.');
  }
  await db.transaction(
    'rw',
    [
      db.userProfiles,
      db.nutritionGoals,
      db.userPreferences,
      db.foodItems,
      db.foodDiary,
      db.recipes,
      db.favouriteFoods,
      db.waterLogs,
      db.stepLogs,
      db.exerciseLogs,
      db.weightLogs,
      db.bodyMeasurements,
      db.achievements,
      db.notificationSettings,
      db.notificationHistory,
      db.reminderSchedules,
      db.userConsent,
    ],
    async () => {
      if (Array.isArray(data.userProfiles) && data.userProfiles.length) await db.userProfiles.bulkPut(data.userProfiles as UserProfile[]);
      if (Array.isArray(data.nutritionGoals) && data.nutritionGoals.length) await db.nutritionGoals.bulkPut(data.nutritionGoals as NutritionGoals[]);
      if (Array.isArray(data.userPreferences) && data.userPreferences.length) await db.userPreferences.bulkPut(data.userPreferences as UserPreferences[]);
      if (Array.isArray(data.customFoodItems) && data.customFoodItems.length) await db.foodItems.bulkPut(data.customFoodItems as FoodItem[]);
      if (Array.isArray(data.foodDiary)) { await db.foodDiary.clear(); if (data.foodDiary.length) await db.foodDiary.bulkPut(data.foodDiary as FoodDiaryEntry[]); }
      if (Array.isArray(data.recipes)) { await db.recipes.clear(); if (data.recipes.length) await db.recipes.bulkPut(data.recipes as Recipe[]); }
      if (Array.isArray(data.favouriteFoods)) { await db.favouriteFoods.clear(); if (data.favouriteFoods.length) await db.favouriteFoods.bulkPut(data.favouriteFoods as FavouriteFood[]); }
      if (Array.isArray(data.waterLogs)) { await db.waterLogs.clear(); if (data.waterLogs.length) await db.waterLogs.bulkPut(data.waterLogs as WaterLog[]); }
      if (Array.isArray(data.stepLogs)) { await db.stepLogs.clear(); if (data.stepLogs.length) await db.stepLogs.bulkPut(data.stepLogs as StepLog[]); }
      if (Array.isArray(data.exerciseLogs)) { await db.exerciseLogs.clear(); if (data.exerciseLogs.length) await db.exerciseLogs.bulkPut(data.exerciseLogs as ExerciseLog[]); }
      if (Array.isArray(data.weightLogs)) { await db.weightLogs.clear(); if (data.weightLogs.length) await db.weightLogs.bulkPut(data.weightLogs as WeightLog[]); }
      if (Array.isArray(data.bodyMeasurements)) { await db.bodyMeasurements.clear(); if (data.bodyMeasurements.length) await db.bodyMeasurements.bulkPut(data.bodyMeasurements as BodyMeasurementLog[]); }
      if (Array.isArray(data.achievements)) { await db.achievements.clear(); if (data.achievements.length) await db.achievements.bulkPut(data.achievements as AchievementRecord[]); }
      if (Array.isArray(data.notificationSettings) && data.notificationSettings.length) await db.notificationSettings.bulkPut(data.notificationSettings as NotificationSettings[]);
      if (Array.isArray(data.notificationHistory)) { await db.notificationHistory.clear(); if (data.notificationHistory.length) await db.notificationHistory.bulkPut(data.notificationHistory as NotificationHistoryItem[]); }
      if (Array.isArray(data.reminderSchedules) && data.reminderSchedules.length) await db.reminderSchedules.bulkPut(data.reminderSchedules as ReminderSchedule[]);
      if (Array.isArray(data.userConsent) && data.userConsent.length) await db.userConsent.bulkPut(data.userConsent as UserConsent[]);
    }
  );
}

export async function clearAllPersonalData() {
  await Promise.all([
    db.foodDiary.clear(),
    db.recipes.clear(),
    db.favouriteFoods.clear(),
    db.waterLogs.clear(),
    db.stepLogs.clear(),
    db.exerciseLogs.clear(),
    db.weightLogs.clear(),
    db.bodyMeasurements.clear(),
    db.achievements.clear(),
    db.notificationHistory.clear(),
  ]);
  await db.userProfiles.put({ ...DEFAULT_PROFILE, onboardingCompleted: false, updatedAt: new Date().toISOString() });
  await db.nutritionGoals.put(createDefaultGoals(DEFAULT_PROFILE));
}
