import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Barcode, Camera, Loader2, Plus, StopCircle } from 'lucide-react';
import { type FoodItem, type MealCategory } from '../../types/health';
import { db } from '../../db/database';
import { scaleFoodNutrition } from '../../lib/calculations';
import { Button, Modal } from '../ui/Primitives';
import { FieldInput, FieldSelect, FormAlert, FormField, SubmitButton } from '../ui/FormKit';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  defaultMeal: MealCategory;
  onSaved: (foodName: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  open,
  onClose,
  selectedDate,
  defaultMeal,
  onSaved,
}) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [scanning, setScanning] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState(100);
  const [meal, setMeal] = useState<MealCategory>(defaultMeal);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    if (!open) {
      void stopCamera();
    }
    return () => {
      void stopCamera();
    };
  }, [open]);

  const lookupBarcode = async (code: string) => {
    const clean = code.replace(/\D/g, '');
    if (clean.length < 8 || clean.length > 14) {
      setError('Enter a valid 8 to 14 digit barcode number.');
      return;
    }
    setLoading(true);
    setError(null);
    setFound(null);
    try {
      // Check local catalog first for offline support
      const local = await db.foodItems.where('barcode').equals(clean).first();
      if (local) {
        setFound(local);
        setGrams(local.servingWeightGrams || 100);
        return;
      }

      const resp = await fetch(`/api/barcode/${encodeURIComponent(clean)}`);
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Product not found.');
        return;
      }
      const item: FoodItem = {
        id: `off-${clean}`,
        name: data.name,
        brand: data.brand,
        category: 'Packaged',
        cuisine: 'packaged',
        state: 'ready',
        servingUnit: 'g',
        servingWeightGrams: data.servingWeightGrams || 100,
        caloriesPer100g: data.caloriesPer100g,
        proteinPer100g: data.proteinPer100g,
        carbsPer100g: data.carbsPer100g,
        fatPer100g: data.fatPer100g,
        fiberPer100g: data.fiberPer100g,
        sugarPer100g: data.sugarPer100g,
        micronutrientsPer100g: data.micronutrientsPer100g,
        dataSource: 'Open Food Facts',
        verificationStatus: 'open_food_facts',
        barcode: clean,
        createdAt: new Date().toISOString(),
      };
      await db.foodItems.put(item);
      setFound(item);
      setGrams(item.servingWeightGrams || 100);
    } catch {
      setError('Offline or lookup service unreachable. Please search manually.');
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    setError(null);
    try {
      const scanner = new Html5Qrcode('barcode-reader-region');
      scannerRef.current = scanner;
      setScanning(true);
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 140 } },
        (decodedText) => {
          setBarcode(decodedText);
          void stopCamera();
          void lookupBarcode(decodedText);
        },
        () => {
          // frame decode miss — normal
        }
      );
    } catch {
      setScanning(false);
      setError('Camera permission denied or unavailable. Enter the barcode digits manually below.');
    }
  };

  const handleAdd = async () => {
    if (!found) return;
    const scaled = scaleFoodNutrition(found, grams);
    await db.foodDiary.add({
      date: selectedDate,
      mealCategory: meal,
      foodId: found.id,
      foodName: found.name,
      brand: found.brand,
      quantity: grams,
      unit: 'g',
      grams,
      ...scaled,
      verificationStatus: found.verificationStatus,
      dataSource: found.dataSource,
      createdAt: new Date().toISOString(),
    });
    onSaved(found.name);
    setFound(null);
    setBarcode('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Scan packaged food barcode"
      description="Uses device camera with permission and Open Food Facts lookup."
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div
          id="barcode-reader-region"
          className={scanning ? 'rounded-xl overflow-hidden border border-[var(--border-color)]' : 'hidden'}
        />

        <div className="flex gap-2">
          {!scanning ? (
            <Button variant="outline" className="w-full justify-center" onClick={startCamera}>
              <Camera className="w-4 h-4" />
              Start camera scanner
            </Button>
          ) : (
            <Button variant="secondary" className="w-full justify-center" onClick={stopCamera}>
              <StopCircle className="w-4 h-4" />
              Stop camera
            </Button>
          )}
        </div>

        <div className="pt-2 border-t border-[var(--border-color)]">
          <FormField htmlFor="manual-barcode" label="Or enter barcode digits manually">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <FieldInput
                  id="manual-barcode"
                  placeholder="e.g. 8901058851298"
                  leftIcon={<Barcode className="w-4 h-4" />}
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  inputMode="numeric"
                />
              </div>
              <SubmitButton type="button" loading={loading} loadingLabel="Searching…" icon={<Barcode className="w-4 h-4" />} onClick={() => lookupBarcode(barcode)}>
                Lookup
              </SubmitButton>
            </div>
          </FormField>
        </div>

        {error && <FormAlert variant="warning">{error}</FormAlert>}

        {found && (
          <div className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] space-y-3.5">
            <div>
              <div className="font-bold text-sm">{found.name}</div>
              <div className="text-xs text-[var(--text-muted)]">
                {[found.brand, found.dataSource, `Barcode ${found.barcode}`].filter(Boolean).join(' · ')}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField htmlFor="bc-grams" label="Amount">
                <FieldInput id="bc-grams" type="number" inputMode="decimal" min={1} max={2000} unit="g" value={grams} onChange={(e) => setGrams(Math.max(1, Number(e.target.value)))} />
              </FormField>
              <FormField htmlFor="bc-meal" label="Meal">
                <FieldSelect id="bc-meal" value={meal} onChange={(e) => setMeal(e.target.value as MealCategory)}>
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snacks</option>
                </FieldSelect>
              </FormField>
            </div>
            {(() => {
              const s = scaleFoodNutrition(found, grams);
              return (
                <div className="text-xs font-mono-num text-[var(--text-secondary)]">
                  <strong>{s.calories} kcal</strong> · P {s.protein}g · C {s.carbs}g · F {s.fat}g · Fiber {s.fiber}g
                </div>
              );
            })()}
            <SubmitButton type="button" fullWidth icon={<Plus className="w-4 h-4" />} onClick={handleAdd}>
              Add to Diary
            </SubmitButton>
          </div>
        )}
      </div>
    </Modal>
  );
};
