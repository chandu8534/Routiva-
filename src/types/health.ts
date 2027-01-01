export type Language = 'en' | 'te' | 'hi';
export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentTheme = 'emerald' | 'ocean' | 'indigo' | 'amber' | 'rose';
export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type FitnessGoal = 'weight_loss' | 'maintenance' | 'weight_gain' | 'muscle_building' | 'general_fitness';
export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type ExerciseType = 'walking' | 'running' | 'cycling' | 'gym' | 'strength' | 'yoga' | 'swimming' | 'custom';
export type IntensityLevel = 'low' | 'moderate' | 'high';
export type ServingUnit = 'g' | 'ml' | 'cup' | 'plate' | 'glass' | 'piece' | 'tbsp' | 'tsp' | 'bowl' | 'roti';
export type FoodVerificationStatus = 'reference' | 'estimated' | 'user_entered' | 'ai_estimated' | 'open_food_facts';
export type DashboardLayout = 'balanced' | 'compact' | 'focus';

export type NavSection =
  | 'dashboard'
  | 'body_3d'
  | 'food_diary'
  | 'nutrition'
  | 'water'
  | 'activity'
  | 'steps'
  | 'weight'
  | 'measurements'
  | 'analytics'
  | 'coach'
  | 'achievements'
  | 'calendar'
  | 'settings';

export interface Micronutrients {
  vitaminA?: number;   // mcg
  vitaminC?: number;   // mg
  vitaminD?: number;   // mcg
  calcium?: number;    // mg
  iron?: number;       // mg
  potassium?: number;  // mg
  sodium?: number;     // mg
}

export interface ServingOption {
  unit: ServingUnit;
  label: string;
  grams: number;
}

export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  category: string;
  cuisine: 'indian' | 'international' | 'oil_ghee' | 'packaged' | 'custom' | 'recipe';
  state: 'cooked' | 'raw' | 'ready';
  servingUnit: ServingUnit;
  servingWeightGrams: number;
  servingOptions?: ServingOption[];
  // All nutrition values are PER 100g (or 100ml) so scaling is always exact and proportional
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sugarPer100g: number;
  micronutrientsPer100g?: Micronutrients;
  dataSource: string;
  verificationStatus: FoodVerificationStatus;
  barcode?: string;
  createdAt: string;
}

export interface FoodDiaryEntry {
  id?: number;
  date: string; // YYYY-MM-DD
  mealCategory: MealCategory;
  foodId: string;
  foodName: string;
  brand?: string;
  quantity: number;       // e.g. 2
  unit: ServingUnit;      // e.g. 'piece'
  grams: number;          // total grams consumed
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  micronutrients: Micronutrients;
  verificationStatus: FoodVerificationStatus;
  dataSource: string;
  isCookingOil?: boolean;
  notes?: string;
  createdAt: string;
}

export interface RecipeIngredient {
  foodId: string;
  foodName: string;
  grams: number;
  state: 'raw' | 'cooked' | 'ready';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
}

export interface Recipe {
  id?: number;
  name: string;
  servings: number;
  cookedTotalGrams: number;
  ingredients: RecipeIngredient[];
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sugarPer100g: number;
  createdAt: string;
}

export interface FavouriteFood {
  foodId: string;
  foodName: string;
  defaultGrams: number;
  defaultUnit: ServingUnit;
  addedAt: string;
}

export interface WaterLog {
  id?: number;
  date: string;
  amountMl: number;
  timestamp: string;
}

export interface StepLog {
  id?: number;
  date: string;
  steps: number;
  distanceKm: number;
  source: 'manual' | 'sensor';
  timestamp: string;
}

export interface ExerciseLog {
  id?: number;
  date: string;
  type: ExerciseType;
  customName?: string;
  durationMinutes: number;
  intensity: IntensityLevel;
  distanceKm?: number;
  caloriesBurned: number;
  notes?: string;
  timestamp: string;
}

export interface WeightLog {
  id?: number;
  date: string;
  weightKg: number;
  bodyFatPercent?: number;
  notes?: string;
  timestamp: string;
}

export interface BodyMeasurementLog {
  id?: number;
  date: string;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  hipCm?: number;
  neckCm?: number;
  bodyFatPercent?: number;
  customLabel?: string;
  customValueCm?: number;
  timestamp: string;
}

export type BodyModelType = 'male' | 'female';

export interface UserProfile {
  id: 'default';
  name: string;
  age: number;
  gender: Gender;
  bodyModel?: BodyModelType;
  skinTone?: string;
  heightCm: number;
  startingWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface NutritionGoals {
  id: 'default';
  calorieTarget: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  sugarLimitGrams: number;
  waterMl: number;
  stepGoal: number;
  weeklyExerciseMinutes: number;
  customOverride: boolean;
  updatedAt: string;
}

export interface DailyRoutine {
  wakeTime: string;      // HH:mm
  breakfastTime: string;
  lunchTime: string;
  dinnerTime: string;
  workoutTime: string;
  sleepTime: string;
  scheduleType: 'standard' | 'shift' | 'student' | 'flexible';
}

export interface UserPreferences {
  id: 'default';
  productName: string;
  language: Language;
  theme: ThemeMode;
  accent: AccentTheme;
  fontScale: number;
  dashboardLayout: DashboardLayout;
  motivationalEnabled: boolean;
  festivalMessagesEnabled: boolean;
  aiConsentGranted: boolean;
  routine: DailyRoutine;
  updatedAt: string;
}

export interface ReminderSchedule {
  id: string;
  key: 'morning' | 'water' | 'steps' | 'walk' | 'workout' | 'weight' | 'nutrition' | 'bedtime' | 'streak_recovery';
  label: string;
  enabled: boolean;
  time: string; // HH:mm
  intervalMinutes?: number; // for water reminders
  soundEnabled: boolean;
  soundType: 'chime' | 'bell' | 'soft';
}

export interface NotificationSettings {
  id: 'default';
  browserPermission: NotificationPermission | 'unsupported';
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  timezone: string;
  emailRemindersEnabled: boolean;
  emailAddress: string;
  weeklyReportEnabled: boolean;
  monthlyReportEnabled: boolean;
  lowProteinAlert: boolean;
  hydrationAlert: boolean;
  stepAlert: boolean;
  calorieAlert: boolean;
  updatedAt: string;
}

export interface NotificationHistoryItem {
  id?: number;
  title: string;
  body: string;
  category: string;
  timestamp: string;
  read: boolean;
}

export interface UserConsent {
  id: 'default';
  localStorageAccepted: boolean;
  aiFoodAnalysisConsent: boolean;
  aiCoachConsent: boolean;
  cloudBackupConsent: boolean;
  acceptedAt: string;
}

export interface AchievementRecord {
  id: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface PhotoFoodSuggestion {
  name: string;
  estimatedGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  confidence: 'low' | 'medium' | 'high';
  notes?: string;
}

export interface HealthScoreBreakdown {
  total: number;
  nutrition: number;
  hydration: number;
  steps: number;
  exercise: number;
  consistency: number;
}
