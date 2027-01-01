import React, { useState } from 'react';
import { ChefHat, Flame, Plus, Tag, Trash2, Utensils } from 'lucide-react';
import { type FoodItem, type RecipeIngredient, type ServingUnit } from '../../types/health';
import { db } from '../../db/database';
import { scaleFoodNutrition } from '../../lib/calculations';
import { round0, round1 } from '../../lib/utils';
import { Button, Modal, SegmentedTabs } from '../ui/Primitives';
import { FieldInput, FieldSelect, FormField, FormSection, SubmitButton } from '../ui/FormKit';

interface CustomFoodRecipeModalProps {
  open: boolean;
  initialMode?: 'custom' | 'recipe';
  foods: FoodItem[];
  onClose: () => void;
  onCreated: (name: string) => void;
}

export const CustomFoodRecipeModal: React.FC<CustomFoodRecipeModalProps> = ({
  open,
  initialMode = 'custom',
  foods,
  onClose,
  onCreated,
}) => {
  const [mode, setMode] = useState<'custom' | 'recipe'>(initialMode);

  // Custom food fields
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [servingGrams, setServingGrams] = useState(100);
  const [servingUnit, setServingUnit] = useState<ServingUnit>('g');
  const [calories, setCalories] = useState(0);
  const [protein, setProtein] = useState(0);
  const [carbs, setCarbs] = useState(0);
  const [fat, setFat] = useState(0);
  const [fiber, setFiber] = useState(0);
  const [sugar, setSugar] = useState(0);

  // Recipe fields
  const [recipeName, setRecipeName] = useState('');
  const [servings, setServings] = useState(4);
  const [cookedGrams, setCookedGrams] = useState(400);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [selectedFoodId, setSelectedFoodId] = useState(foods[0]?.id ?? '');
  const [ingGrams, setIngGrams] = useState(100);
  const [ingState, setIngState] = useState<'raw' | 'cooked' | 'ready'>('raw');

  const handleSaveCustom = async () => {
    if (!name.trim()) return;
    const base = Math.max(1, servingGrams);
    const scale = 100 / base;
    const item: FoodItem = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      brand: brand.trim() || undefined,
      category: 'Custom',
      cuisine: 'custom',
      state: 'ready',
      servingUnit,
      servingWeightGrams: base,
      caloriesPer100g: round0(calories * scale),
      proteinPer100g: round1(protein * scale),
      carbsPer100g: round1(carbs * scale),
      fatPer100g: round1(fat * scale),
      fiberPer100g: round1(fiber * scale),
      sugarPer100g: round1(sugar * scale),
      dataSource: 'User Custom Entry',
      verificationStatus: 'user_entered',
      createdAt: new Date().toISOString(),
    };
    await db.foodItems.put(item);
    onCreated(item.name);
    setName('');
    setBrand('');
    setCalories(0);
    setProtein(0);
    setCarbs(0);
    setFat(0);
    setFiber(0);
    setSugar(0);
    onClose();
  };

  const handleAddIngredient = () => {
    const food = foods.find((f) => f.id === selectedFoodId);
    if (!food) return;
    const scaled = scaleFoodNutrition(food, ingGrams);
    setIngredients((prev) => [
      ...prev,
      {
        foodId: food.id,
        foodName: food.name,
        grams: ingGrams,
        state: ingState,
        calories: scaled.calories,
        protein: scaled.protein,
        carbs: scaled.carbs,
        fat: scaled.fat,
        fiber: scaled.fiber,
        sugar: scaled.sugar,
      },
    ]);
  };

  const totals = ingredients.reduce(
    (acc, i) => ({
      calories: acc.calories + i.calories,
      protein: acc.protein + i.protein,
      carbs: acc.carbs + i.carbs,
      fat: acc.fat + i.fat,
      fiber: acc.fiber + i.fiber,
      sugar: acc.sugar + i.sugar,
      rawGrams: acc.rawGrams + i.grams,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, rawGrams: 0 }
  );

  const handleSaveRecipe = async () => {
    if (!recipeName.trim() || ingredients.length === 0) return;
    const finalWeight = Math.max(10, cookedGrams || totals.rawGrams);
    const factor = 100 / finalWeight;
    const now = new Date().toISOString();

    await db.recipes.add({
      name: recipeName.trim(),
      servings: Math.max(1, servings),
      cookedTotalGrams: finalWeight,
      ingredients,
      caloriesPer100g: round0(totals.calories * factor),
      proteinPer100g: round1(totals.protein * factor),
      carbsPer100g: round1(totals.carbs * factor),
      fatPer100g: round1(totals.fat * factor),
      fiberPer100g: round1(totals.fiber * factor),
      sugarPer100g: round1(totals.sugar * factor),
      createdAt: now,
    });

    const servingWeight = Math.round(finalWeight / Math.max(1, servings));
    await db.foodItems.put({
      id: `recipe-${Date.now()}`,
      name: recipeName.trim(),
      category: 'Recipes',
      cuisine: 'recipe',
      state: 'cooked',
      servingUnit: 'bowl',
      servingWeightGrams: servingWeight,
      servingOptions: [
        { unit: 'bowl', label: `1 serving (${servingWeight}g)`, grams: servingWeight },
        { unit: 'g', label: 'Grams', grams: 100 },
      ],
      caloriesPer100g: round0(totals.calories * factor),
      proteinPer100g: round1(totals.protein * factor),
      carbsPer100g: round1(totals.carbs * factor),
      fatPer100g: round1(totals.fat * factor),
      fiberPer100g: round1(totals.fiber * factor),
      sugarPer100g: round1(totals.sugar * factor),
      dataSource: 'Custom Recipe',
      verificationStatus: 'user_entered',
      createdAt: now,
    });

    onCreated(recipeName.trim());
    setRecipeName('');
    setIngredients([]);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'custom' ? 'Create custom food' : 'Build custom recipe'}
      description="Stored privately in your local catalog. Recipe calculations adjust for cooked yield weight."
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <SegmentedTabs
          value={mode}
          onChange={(v) => setMode(v as 'custom' | 'recipe')}
          options={[
            { value: 'custom', label: 'Custom Food' },
            { value: 'recipe', label: 'Multi-Ingredient Recipe' },
          ]}
        />

        {mode === 'custom' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSaveCustom();
            }}
            className="space-y-5"
          >
            <FormSection icon={<Utensils className="w-4 h-4" />} title="Food details">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField htmlFor="cf-name" label="Food name" required>
                  <FieldInput id="cf-name" leftIcon={<Utensils className="w-4 h-4" />} placeholder="e.g. Homemade Ragi Malt" value={name} onChange={(e) => setName(e.target.value)} required />
                </FormField>
                <FormField htmlFor="cf-brand" label="Brand" optional>
                  <FieldInput id="cf-brand" leftIcon={<Tag className="w-4 h-4" />} placeholder="e.g. Homemade" value={brand} onChange={(e) => setBrand(e.target.value)} />
                </FormField>
                <FormField htmlFor="cf-serving" label="Serving weight" required>
                  <FieldInput id="cf-serving" type="number" inputMode="decimal" min={1} unit={servingUnit === 'ml' ? 'ml' : 'g'} value={servingGrams} onChange={(e) => setServingGrams(Math.max(1, Number(e.target.value)))} />
                </FormField>
                <FormField htmlFor="cf-unit" label="Serving unit">
                  <FieldSelect id="cf-unit" value={servingUnit} onChange={(e) => setServingUnit(e.target.value as ServingUnit)}>
                    <option value="g">g</option>
                    <option value="ml">ml</option>
                    <option value="cup">cup</option>
                    <option value="bowl">bowl / katori</option>
                    <option value="plate">plate</option>
                    <option value="glass">glass</option>
                    <option value="piece">piece</option>
                    <option value="roti">roti</option>
                    <option value="tbsp">tbsp</option>
                    <option value="tsp">tsp</option>
                  </FieldSelect>
                </FormField>
              </div>
            </FormSection>

            <FormSection icon={<Flame className="w-4 h-4" />} title="Nutrition per serving" description="Values automatically scale to 100g/ml for accurate diary logging.">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <FormField htmlFor="cf-cal" label="Calories"><FieldInput id="cf-cal" type="number" inputMode="decimal" min={0} unit="kcal" value={calories} onChange={(e) => setCalories(Math.max(0, Number(e.target.value)))} /></FormField>
                <FormField htmlFor="cf-p" label="Protein"><FieldInput id="cf-p" type="number" inputMode="decimal" min={0} step="0.1" unit="g" value={protein} onChange={(e) => setProtein(Math.max(0, Number(e.target.value)))} /></FormField>
                <FormField htmlFor="cf-c" label="Carbs"><FieldInput id="cf-c" type="number" inputMode="decimal" min={0} step="0.1" unit="g" value={carbs} onChange={(e) => setCarbs(Math.max(0, Number(e.target.value)))} /></FormField>
                <FormField htmlFor="cf-f" label="Fat"><FieldInput id="cf-f" type="number" inputMode="decimal" min={0} step="0.1" unit="g" value={fat} onChange={(e) => setFat(Math.max(0, Number(e.target.value)))} /></FormField>
                <FormField htmlFor="cf-fib" label="Fiber"><FieldInput id="cf-fib" type="number" inputMode="decimal" min={0} step="0.1" unit="g" value={fiber} onChange={(e) => setFiber(Math.max(0, Number(e.target.value)))} /></FormField>
                <FormField htmlFor="cf-sug" label="Sugar"><FieldInput id="cf-sug" type="number" inputMode="decimal" min={0} step="0.1" unit="g" value={sugar} onChange={(e) => setSugar(Math.max(0, Number(e.target.value)))} /></FormField>
              </div>
            </FormSection>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
              <Button variant="ghost" onClick={onClose} className="justify-center">Cancel</Button>
              <SubmitButton disabled={!name.trim()} icon={<Plus className="w-4 h-4" />}>Save Custom Food</SubmitButton>
            </div>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSaveRecipe();
            }}
            className="space-y-4"
          >
            <FormSection icon={<ChefHat className="w-4 h-4" />} title="Recipe basics">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField htmlFor="rc-name" label="Recipe name" required className="sm:col-span-1">
                  <FieldInput id="rc-name" leftIcon={<ChefHat className="w-4 h-4" />} placeholder="e.g. Palak Dal" value={recipeName} onChange={(e) => setRecipeName(e.target.value)} required />
                </FormField>
                <FormField htmlFor="rc-serv" label="Servings">
                  <FieldInput id="rc-serv" type="number" inputMode="numeric" min={1} max={50} unit="srv" value={servings} onChange={(e) => setServings(Math.max(1, Number(e.target.value)))} />
                </FormField>
                <FormField htmlFor="rc-yield" label="Cooked yield">
                  <FieldInput id="rc-yield" type="number" inputMode="numeric" min={10} unit="g" value={cookedGrams} onChange={(e) => setCookedGrams(Math.max(10, Number(e.target.value)))} />
                </FormField>
              </div>
            </FormSection>

            <div className="p-4 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-color)] space-y-3">
              <div className="text-xs font-bold text-[var(--text-secondary)]">Add ingredient</div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <FieldSelect value={selectedFoodId} onChange={(e) => setSelectedFoodId(e.target.value)}>
                    {foods.map((f) => (
                      <option key={f.id} value={f.id}>{f.name} ({f.state})</option>
                    ))}
                  </FieldSelect>
                </div>
                <div className="sm:col-span-3">
                  <FieldInput type="number" inputMode="decimal" min={1} unit="g" value={ingGrams} onChange={(e) => setIngGrams(Math.max(1, Number(e.target.value)))} />
                </div>
                <div className="sm:col-span-2">
                  <FieldSelect value={ingState} onChange={(e) => setIngState(e.target.value as 'raw' | 'cooked' | 'ready')}>
                    <option value="raw">Raw</option>
                    <option value="cooked">Cooked</option>
                  </FieldSelect>
                </div>
                <div className="sm:col-span-2">
                  <Button size="md" className="w-full justify-center min-h-[44px]" onClick={handleAddIngredient}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {ingredients.length > 0 && (
              <div className="space-y-1.5 max-h-44 overflow-y-auto divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-2xl px-3.5 bg-[var(--bg-surface-solid)]">
                {ingredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between py-2.5 text-xs gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{ing.foodName}</div>
                      <div className="text-[var(--text-muted)] font-mono-num">
                        {ing.grams}g ({ing.state}) · {ing.calories} kcal · P {ing.protein}g
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIngredients((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-[var(--text-muted)] hover:text-rose-600 p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer"
                      aria-label="Remove ingredient"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-xs font-mono-num text-[var(--text-secondary)]">
              Whole recipe: <strong className="text-[var(--text-primary)]">{round0(totals.calories)} kcal</strong> · P {round1(totals.protein)}g · C {round1(totals.carbs)}g · F {round1(totals.fat)}g
              <div className="mt-1 text-emerald-700 dark:text-emerald-300 font-semibold">
                Per serving: {round0(totals.calories / Math.max(1, servings))} kcal
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1">
              <Button variant="ghost" onClick={onClose} className="justify-center">Cancel</Button>
              <SubmitButton disabled={!recipeName.trim() || ingredients.length === 0} icon={<ChefHat className="w-4 h-4" />}>
                Save Recipe
              </SubmitButton>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
