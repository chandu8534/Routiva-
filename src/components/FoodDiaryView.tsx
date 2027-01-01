import React, { useMemo, useState } from 'react';
import {
  Barcode,
  Camera,
  Copy,
  Heart,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {
  type FavouriteFood,
  type FoodDiaryEntry,
  type FoodItem,
  type MealCategory,
  type NutritionGoals,
  type ServingUnit,
} from '../types/health';
import { type TranslationDict } from '../i18n/translations';
import { db } from '../db/database';
import { scaleFoodNutrition } from '../lib/calculations';
import { addDaysISO, round0, round1 } from '../lib/utils';
import { Button, Card, Modal, ProgressBar, SegmentedTabs } from './ui/Primitives';
import { FieldInput, FieldSelect, FormField, SubmitButton } from './ui/FormKit';
import { SectionHero3D } from './ui/SectionHero3D';
import { PhotoEstimateModal } from './modals/PhotoEstimateModal';
import { BarcodeScannerModal } from './modals/BarcodeScannerModal';
import { CustomFoodRecipeModal } from './modals/CustomFoodRecipeModal';

interface FoodDiaryViewProps {
  selectedDate: string;
  goals: NutritionGoals;
  foods: FoodItem[];
  diaryEntries: FoodDiaryEntry[];
  favourites: FavouriteFood[];
  aiConsentGranted: boolean;
  onGrantAiConsent: () => Promise<void>;
  t: TranslationDict;
  onFeedback: (msg: string) => void;
}

const MEAL_ORDER: MealCategory[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const FoodDiaryView: React.FC<FoodDiaryViewProps> = ({
  selectedDate,
  goals,
  foods,
  diaryEntries,
  favourites,
  aiConsentGranted,
  onGrantAiConsent,
  t,
  onFeedback,
}) => {
  const [search, setSearch] = useState('');
  const [catalogTab, setCatalogTab] = useState('all');
  const [activeMeal, setActiveMeal] = useState<MealCategory>('breakfast');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState<ServingUnit>('g');
  const [gramsOverride, setGramsOverride] = useState(100);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customMode, setCustomMode] = useState<'custom' | 'recipe'>('custom');

  const dayEntries = useMemo(
    () => diaryEntries.filter((e) => e.date === selectedDate),
    [diaryEntries, selectedDate]
  );

  const favIds = useMemo(() => new Set(favourites.map((f) => f.foodId)), [favourites]);

  const totals = useMemo(() => {
    const cal = round0(dayEntries.reduce((s, e) => s + e.calories, 0));
    const protein = round1(dayEntries.reduce((s, e) => s + e.protein, 0));
    const carbs = round1(dayEntries.reduce((s, e) => s + e.carbs, 0));
    const fat = round1(dayEntries.reduce((s, e) => s + e.fat, 0));
    const fiber = round1(dayEntries.reduce((s, e) => s + e.fiber, 0));
    const sugar = round1(dayEntries.reduce((s, e) => s + e.sugar, 0));
    const oilCal = round0(dayEntries.filter((e) => e.isCookingOil).reduce((s, e) => s + e.calories, 0));
    return { cal, protein, carbs, fat, fiber, sugar, oilCal, remaining: goals.calorieTarget - cal };
  }, [dayEntries, goals.calorieTarget]);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods
      .filter((f) => {
        if (catalogTab === 'indian' && f.cuisine !== 'indian') return false;
        if (catalogTab === 'international' && f.cuisine !== 'international') return false;
        if (catalogTab === 'oil_ghee' && f.cuisine !== 'oil_ghee') return false;
        if (catalogTab === 'favourites' && !favIds.has(f.id)) return false;
        if (catalogTab === 'recipes' && f.cuisine !== 'recipe') return false;
        if (catalogTab === 'custom' && f.cuisine !== 'custom') return false;
        if (!q) return true;
        return (
          f.name.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          (f.brand?.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 60);
  }, [foods, search, catalogTab, favIds]);

  const openFoodPicker = (food: FoodItem, meal?: MealCategory) => {
    if (meal) setActiveMeal(meal);
    setSelectedFood(food);
    setQuantity(1);
    const defaultOpt = food.servingOptions?.[0];
    if (defaultOpt) {
      setUnit(defaultOpt.unit);
      setGramsOverride(defaultOpt.grams);
    } else {
      setUnit(food.servingUnit);
      setGramsOverride(food.servingWeightGrams || 100);
    }
  };

  const computeGrams = (food: FoodItem, qty: number, chosenUnit: ServingUnit, manualGrams: number) => {
    if (chosenUnit === 'g' || chosenUnit === 'ml') return Math.max(1, round0(manualGrams));
    const opt = food.servingOptions?.find((o) => o.unit === chosenUnit);
    const perUnit = opt ? opt.grams : food.servingWeightGrams || 100;
    return Math.max(1, round0(qty * perUnit));
  };

  const handleConfirmAddFood = async () => {
    if (!selectedFood) return;
    const totalGrams = computeGrams(selectedFood, quantity, unit, gramsOverride);
    const scaled = scaleFoodNutrition(selectedFood, totalGrams);
    await db.foodDiary.add({
      date: selectedDate,
      mealCategory: activeMeal,
      foodId: selectedFood.id,
      foodName: selectedFood.name,
      brand: selectedFood.brand,
      quantity: unit === 'g' || unit === 'ml' ? totalGrams : quantity,
      unit,
      grams: totalGrams,
      ...scaled,
      isCookingOil: selectedFood.cuisine === 'oil_ghee',
      verificationStatus: selectedFood.verificationStatus,
      dataSource: selectedFood.dataSource,
      createdAt: new Date().toISOString(),
    });
    onFeedback(`Added ${selectedFood.name} (${scaled.calories} kcal)`);
    setSelectedFood(null);
    setAddModalOpen(false);
  };

  const toggleFav = async (food: FoodItem) => {
    if (favIds.has(food.id)) {
      await db.favouriteFoods.delete(food.id);
      onFeedback(`Removed ${food.name} from favourites`);
    } else {
      await db.favouriteFoods.put({
        foodId: food.id,
        foodName: food.name,
        defaultGrams: food.servingWeightGrams || 100,
        defaultUnit: food.servingUnit,
        addedAt: new Date().toISOString(),
      });
      onFeedback(`Saved ${food.name} to favourites`);
    }
  };

  const handleCopyPreviousDay = async () => {
    const prevDate = addDaysISO(selectedDate, -1);
    const prevEntries = diaryEntries.filter((e) => e.date === prevDate);
    if (prevEntries.length === 0) {
      onFeedback(`No meals recorded on ${prevDate} to copy.`);
      return;
    }
    const now = new Date().toISOString();
    for (const e of prevEntries) {
      const { id: _ignore, ...rest } = e;
      await db.foodDiary.add({ ...rest, date: selectedDate, createdAt: now });
    }
    onFeedback(`Copied ${prevEntries.length} items from ${prevDate}`);
  };

  const handleDeleteEntry = async (id?: number) => {
    if (!id) return;
    await db.foodDiary.delete(id);
    onFeedback('Removed food entry');
  };

  const mealPalette: Record<MealCategory, { border: string; headerBg: string; kcalText: string }> = {
    breakfast: {
      border: 'border-amber-400/30',
      headerBg: 'bg-gradient-to-r from-amber-500/12 to-orange-500/10',
      kcalText: 'text-amber-600 dark:text-amber-400',
    },
    lunch: {
      border: 'border-emerald-400/30',
      headerBg: 'bg-gradient-to-r from-emerald-500/12 to-teal-500/10',
      kcalText: 'text-emerald-600 dark:text-emerald-400',
    },
    dinner: {
      border: 'border-indigo-400/30',
      headerBg: 'bg-gradient-to-r from-indigo-500/12 to-violet-500/10',
      kcalText: 'text-indigo-600 dark:text-indigo-400',
    },
    snack: {
      border: 'border-rose-400/30',
      headerBg: 'bg-gradient-to-r from-rose-500/12 to-pink-500/10',
      kcalText: 'text-rose-600 dark:text-rose-400',
    },
  };

  const foodScore = Math.min(100, Math.round((totals.cal / Math.max(1, goals.calorieTarget)) * 100));

  return (
    <div className="space-y-5">
      <SectionHero3D
        theme="food"
        eyebrow="Nutrition Diary"
        title="Food & Meal Tracker"
        subtitle="Track Indian & international meals, custom recipes, cooking oils, barcode scans, and photo estimates."
        icon={<UtensilsCrossed className="w-5 h-5" />}
        score={foodScore}
        stats={[
          { label: t.common.consumed, value: `${totals.cal} kcal` },
          { label: t.common.remaining, value: `${totals.remaining} kcal` },
          { label: 'Fiber / Sugar', value: `${totals.fiber}g / ${totals.sugar}g` },
          ...(totals.oilCal > 0 ? [{ label: 'Oils / Ghee', value: `${totals.oilCal} kcal` }] : []),
        ]}
      />

      {/* Shimmering Macro Balance Card */}
      <Card tilt className="bg-gradient-to-r from-emerald-500/8 via-[var(--bg-surface)] to-amber-500/8 border-emerald-400/25">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs"><span className="font-semibold text-emerald-700 dark:text-emerald-300">{t.common.protein}</span><span className="font-mono-num font-bold">{totals.protein} / {goals.proteinGrams}g</span></div>
            <ProgressBar value={totals.protein} max={goals.proteinGrams} gradient="linear-gradient(90deg, #10b981, #14b8a6)" height={8} />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs"><span className="font-semibold text-blue-700 dark:text-blue-300">{t.common.carbs}</span><span className="font-mono-num font-bold">{totals.carbs} / {goals.carbsGrams}g</span></div>
            <ProgressBar value={totals.carbs} max={goals.carbsGrams} gradient="linear-gradient(90deg, #3b82f6, #06b6d4)" height={8} />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs"><span className="font-semibold text-amber-700 dark:text-amber-300">{t.common.fat}</span><span className="font-mono-num font-bold">{totals.fat} / {goals.fatGrams}g</span></div>
            <ProgressBar value={totals.fat} max={goals.fatGrams} gradient="linear-gradient(90deg, #f59e0b, #f97316)" height={8} />
          </div>
        </div>
      </Card>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setAddModalOpen(true)}>
          <Plus className="w-4 h-4" />
          {t.food.addFood}
        </Button>
        <Button variant="outline" onClick={() => setPhotoOpen(true)}>
          <Camera className="w-4 h-4 text-violet-500" />
          {t.food.photoEstimate}
        </Button>
        <Button variant="outline" onClick={() => setBarcodeOpen(true)}>
          <Barcode className="w-4 h-4 text-sky-500" />
          {t.food.barcodeScan}
        </Button>
        <Button variant="outline" onClick={() => { setCustomMode('custom'); setCustomOpen(true); }}>
          {t.food.createCustom}
        </Button>
        <Button variant="outline" onClick={() => { setCustomMode('recipe'); setCustomOpen(true); }}>
          {t.food.createRecipe}
        </Button>
        <Button variant="ghost" onClick={handleCopyPreviousDay}>
          <Copy className="w-4 h-4" />
          {t.food.copyPreviousDay}
        </Button>
      </div>

      {/* Meal Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {MEAL_ORDER.map((meal) => {
          const items = dayEntries.filter((e) => e.mealCategory === meal);
          const mealCal = round0(items.reduce((s, e) => s + e.calories, 0));
          const mp = mealPalette[meal];
          return (
            <Card key={meal} tilt padded={false} className={`overflow-hidden ${mp.border}`}>
              <div className={`px-5 py-3.5 border-b border-[var(--border-color)] flex items-center justify-between gap-2 ${mp.headerBg}`}>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{t.meals[meal]}</h3>
                  <div className={`text-xs font-mono-num font-semibold ${mp.kcalText}`}>
                    {mealCal} kcal · {items.length} {items.length === 1 ? 'item' : 'items'}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setActiveMeal(meal);
                    setAddModalOpen(true);
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </Button>
              </div>
              {items.length === 0 ? (
                <div className="px-5 py-6 text-xs text-[var(--text-muted)] flex items-center gap-2">
                  <UtensilsCrossed className="w-3.5 h-3.5 opacity-60" />
                  <span>Nothing logged for {t.meals[meal].toLowerCase()}.</span>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-color)]">
                  {items.map((entry) => (
                    <div key={entry.id} className="px-5 py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--text-primary)] truncate">
                          {entry.foodName}
                          {entry.brand ? <span className="text-xs text-[var(--text-muted)] font-normal"> · {entry.brand}</span> : null}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] font-mono-num mt-0.5">
                          {entry.grams}g · P {entry.protein}g · C {entry.carbs}g · F {entry.fat}g · {entry.verificationStatus === 'ai_estimated' ? 'AI estimate' : entry.dataSource}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-num text-sm font-semibold">{entry.calories} kcal</span>
                        <button
                          onClick={() => handleDeleteEntry(entry.id)}
                          aria-label={`Remove ${entry.foodName}`}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Add Food Catalog Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => {
          setAddModalOpen(false);
          setSelectedFood(null);
        }}
        title={selectedFood ? selectedFood.name : `Add food to ${t.meals[activeMeal]}`}
        description={
          selectedFood
            ? `${selectedFood.dataSource} · ${selectedFood.state} · Reference per 100g: ${selectedFood.caloriesPer100g} kcal`
            : 'Search Indian, international, oil & ghee, favourites, recipes, or custom foods.'
        }
        maxWidth="max-w-2xl"
      >
        {!selectedFood ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-8">
                <FieldInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.food.searchPlaceholder}
                  leftIcon={<Search className="w-4 h-4" />}
                  autoFocus
                />
              </div>
              <div className="sm:col-span-4">
                <FieldSelect
                  value={activeMeal}
                  onChange={(e) => setActiveMeal(e.target.value as MealCategory)}
                  leftIcon={<UtensilsCrossed className="w-4 h-4" />}
                >
                  {MEAL_ORDER.map((m) => (
                    <option key={m} value={m}>{t.meals[m]}</option>
                  ))}
                </FieldSelect>
              </div>
            </div>

            <SegmentedTabs
              value={catalogTab}
              onChange={setCatalogTab}
              options={[
                { value: 'all', label: 'All' },
                { value: 'indian', label: t.food.indianTab },
                { value: 'international', label: t.food.internationalTab },
                { value: 'oil_ghee', label: t.food.oilsTab },
                { value: 'favourites', label: t.food.favouritesTab },
                { value: 'recipes', label: t.food.recipesTab },
                { value: 'custom', label: t.food.customTab },
              ]}
            />

            <div className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-xl max-h-80 overflow-y-auto">
              {filteredFoods.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                  No matching foods. Try another search or create a custom food.
                </div>
              ) : (
                filteredFoods.map((food) => {
                  const isFav = favIds.has(food.id);
                  return (
                    <div key={food.id} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-subtle)]/70">
                      <button
                        type="button"
                        onClick={() => openFoodPicker(food)}
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {food.name}
                          {food.brand ? <span className="text-xs text-[var(--text-muted)] font-normal"> · {food.brand}</span> : null}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] font-mono-num">
                          {food.caloriesPer100g} kcal/100g · P {food.proteinPer100g}g · C {food.carbsPer100g}g · F {food.fatPer100g}g · {food.state}
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleFav(food)}
                          aria-label={isFav ? 'Remove favourite' : 'Add favourite'}
                          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                        </button>
                        <Button size="sm" variant="secondary" onClick={() => openFoodPicker(food)}>
                          Select
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <FormField htmlFor="fd-unit" label="Serving unit">
                <FieldSelect
                  id="fd-unit"
                  value={unit}
                  onChange={(e) => {
                    const nextUnit = e.target.value as ServingUnit;
                    setUnit(nextUnit);
                    if (nextUnit === 'g' || nextUnit === 'ml') {
                      setGramsOverride(selectedFood.servingWeightGrams || 100);
                    }
                  }}
                >
                  <option value="g">Grams (g)</option>
                  <option value="ml">Millilitres (ml)</option>
                  {(selectedFood.servingOptions ?? [
                    { unit: selectedFood.servingUnit, label: `1 ${selectedFood.servingUnit} (${selectedFood.servingWeightGrams}g)`, grams: selectedFood.servingWeightGrams },
                  ])
                    .filter((o) => o.unit !== 'g' && o.unit !== 'ml')
                    .map((o) => (
                      <option key={o.unit} value={o.unit}>{o.label}</option>
                    ))}
                </FieldSelect>
              </FormField>
              {unit === 'g' || unit === 'ml' ? (
                <FormField htmlFor="fd-grams" label="Amount" required>
                  <FieldInput
                    id="fd-grams"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    max={5000}
                    unit={unit}
                    value={gramsOverride}
                    onChange={(e) => setGramsOverride(Math.max(1, Number(e.target.value)))}
                  />
                </FormField>
              ) : (
                <FormField htmlFor="fd-qty" label="Quantity" required>
                  <FieldInput
                    id="fd-qty"
                    type="number"
                    inputMode="decimal"
                    min={0.25}
                    step={0.25}
                    max={50}
                    unit={unit}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(0.25, Number(e.target.value)))}
                  />
                </FormField>
              )}
              <FormField htmlFor="fd-meal" label="Meal category">
                <FieldSelect id="fd-meal" value={activeMeal} onChange={(e) => setActiveMeal(e.target.value as MealCategory)}>
                  {MEAL_ORDER.map((m) => (
                    <option key={m} value={m}>{t.meals[m]}</option>
                  ))}
                </FieldSelect>
              </FormField>
            </div>

            {(() => {
              const grams = computeGrams(selectedFood, quantity, unit, gramsOverride);
              const scaled = scaleFoodNutrition(selectedFood, grams);
              return (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-[var(--bg-subtle)] to-teal-500/10 border border-emerald-500/20 space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[var(--text-secondary)]">Calculated for <strong className="font-mono-num">{grams}g</strong></span>
                    <span className="font-mono-num text-xl font-bold text-emerald-600 dark:text-emerald-400">{scaled.calories} kcal</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2 text-center pt-2.5 border-t border-[var(--border-color)] text-xs font-mono-num">
                    <div><div className="text-[11px] text-[var(--text-muted)]">Protein</div><div className="font-semibold">{scaled.protein}g</div></div>
                    <div><div className="text-[11px] text-[var(--text-muted)]">Carbs</div><div className="font-semibold">{scaled.carbs}g</div></div>
                    <div><div className="text-[11px] text-[var(--text-muted)]">Fat</div><div className="font-semibold">{scaled.fat}g</div></div>
                    <div><div className="text-[11px] text-[var(--text-muted)]">Fiber</div><div className="font-semibold">{scaled.fiber}g</div></div>
                    <div><div className="text-[11px] text-[var(--text-muted)]">Sugar</div><div className="font-semibold">{scaled.sugar}g</div></div>
                  </div>
                </div>
              );
            })()}

            <p className="text-[11px] text-[var(--text-muted)]">
              Source: {selectedFood.dataSource} · Status: {selectedFood.verificationStatus}. Values are reference approximations; log cooking oils or ghee separately.
            </p>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
              <Button variant="ghost" onClick={() => setSelectedFood(null)} className="justify-center">Back to search</Button>
              <SubmitButton type="button" onClick={handleConfirmAddFood} icon={<Plus className="w-4 h-4" />}>
                Add to {t.meals[activeMeal]}
              </SubmitButton>
            </div>
          </div>
        )}
      </Modal>

      <PhotoEstimateModal
        open={photoOpen}
        onClose={() => setPhotoOpen(false)}
        selectedDate={selectedDate}
        defaultMeal={activeMeal}
        aiConsentGranted={aiConsentGranted}
        onGrantConsent={onGrantAiConsent}
        onSaved={(count) => onFeedback(`Added ${count} estimated food item(s)`)}
      />

      <BarcodeScannerModal
        open={barcodeOpen}
        onClose={() => setBarcodeOpen(false)}
        selectedDate={selectedDate}
        defaultMeal={activeMeal}
        onSaved={(name) => onFeedback(`Added ${name} via barcode lookup`)}
      />

      <CustomFoodRecipeModal
        open={customOpen}
        initialMode={customMode}
        foods={foods}
        onClose={() => setCustomOpen(false)}
        onCreated={(name) => onFeedback(`Created "${name}" in your catalog`)}
      />
    </div>
  );
};
