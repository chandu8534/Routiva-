import React, { useRef, useState } from 'react';
import { Camera, Check, Image as ImageIcon, Loader2, ShieldAlert } from 'lucide-react';
import { type MealCategory, type PhotoFoodSuggestion } from '../../types/health';
import { db } from '../../db/database';
import { round0, round1 } from '../../lib/utils';
import { Button, Modal } from '../ui/Primitives';
import { FieldInput, FieldSelect, FormAlert, FormField, SubmitButton } from '../ui/FormKit';

interface PhotoEstimateModalProps {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  defaultMeal: MealCategory;
  aiConsentGranted: boolean;
  onGrantConsent: () => Promise<void>;
  onSaved: (count: number) => void;
}

export const PhotoEstimateModal: React.FC<PhotoEstimateModalProps> = ({
  open,
  onClose,
  selectedDate,
  defaultMeal,
  aiConsentGranted,
  onGrantConsent,
  onSaved,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [meal, setMeal] = useState<MealCategory>(defaultMeal);
  const [preview, setPreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Array<PhotoFoodSuggestion & { selected: boolean; origGrams: number }>>([]);
  const [disclaimer, setDisclaimer] = useState('');

  const handleFile = (file?: File) => {
    if (!file) return;
    setError(null);
    setItems([]);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5 MB.');
      return;
    }
    setMimeType(file.type as 'image/jpeg' | 'image/png' | 'image/webp');
    const reader = new FileReader();
    reader.onload = () => setPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!preview) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/food/estimate-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: preview,
          mimeType,
          notes: notes.trim() || undefined,
          consentGranted: true,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Could not analyze food photo.');
        return;
      }
      const list = Array.isArray(data.items) ? (data.items as PhotoFoodSuggestion[]) : [];
      setItems(
        list.map((it) => ({
          ...it,
          estimatedGrams: Math.max(10, round0(it.estimatedGrams)),
          origGrams: Math.max(10, round0(it.estimatedGrams)),
          selected: true,
        }))
      );
      setDisclaimer(data.disclaimer || 'These are visual estimates — please confirm before logging.');
    } catch {
      setError('Network error or offline. Food photo estimation requires an internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmLog = async () => {
    const selected = items.filter((i) => i.selected);
    if (selected.length === 0) return;
    const now = new Date().toISOString();
    for (const item of selected) {
      const scale = item.origGrams > 0 ? item.estimatedGrams / item.origGrams : 1;
      await db.foodDiary.add({
        date: selectedDate,
        mealCategory: meal,
        foodId: `ai-photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        foodName: item.name,
        quantity: item.estimatedGrams,
        unit: 'g',
        grams: item.estimatedGrams,
        calories: round0(item.calories * scale),
        protein: round1(item.protein * scale),
        carbs: round1(item.carbs * scale),
        fat: round1(item.fat * scale),
        fiber: round1(item.fiber * scale),
        sugar: round1(item.sugar * scale),
        micronutrients: {},
        verificationStatus: 'ai_estimated',
        dataSource: 'Photo Estimate (user confirmed)',
        notes: item.notes,
        createdAt: now,
      });
    }
    onSaved(selected.length);
    setPreview(null);
    setItems([]);
    setNotes('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Estimate food from photo"
      description="Upload or capture a meal photo, then verify every item and portion before logging."
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {!aiConsentGranted && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-2.5">
            <div className="flex items-start gap-2.5 text-sm font-medium text-amber-900 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Explicit privacy consent required</span>
            </div>
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              Food photos are sent to the server only when you tap Analyze. They are processed statelessly for nutrition estimation and are never stored on the server.
            </p>
            <Button size="sm" onClick={onGrantConsent}>
              Allow food photo estimation
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField htmlFor="photo-meal" label="Meal category">
            <FieldSelect id="photo-meal" value={meal} onChange={(e) => setMeal(e.target.value as MealCategory)}>
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snacks</option>
            </FieldSelect>
          </FormField>
          <FormField htmlFor="photo-notes" label="Context hint" optional>
            <FieldInput
              id="photo-notes"
              placeholder='e.g. "2 tsp ghee, brown rice"'
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </FormField>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {!preview ? (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full border border-dashed border-[var(--border-strong)] rounded-xl py-10 px-4 flex flex-col items-center gap-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-[var(--bg-subtle)] flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <span className="text-sm font-medium text-[var(--text-primary)]">Take photo or choose image</span>
            <span className="text-xs text-[var(--text-muted)]">JPEG, PNG, or WebP · Max 5 MB</span>
          </button>
        ) : (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-[var(--border-color)] max-h-60 bg-[var(--bg-subtle)]">
              <img src={preview} alt="Selected meal preview" className="w-full max-h-60 object-contain" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <ImageIcon className="w-3.5 h-3.5" />
                Change photo
              </Button>
              <Button size="sm" onClick={handleAnalyze} disabled={loading || !aiConsentGranted}>
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                {loading ? 'Analyzing...' : 'Analyze meal'}
              </Button>
            </div>
          </div>
        )}

        {error && <FormAlert variant="error">{error}</FormAlert>}

        {items.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-[var(--border-color)]">
            <div className="text-xs text-[var(--text-muted)]">{disclaimer}</div>
            <div className="space-y-2.5">
              {items.map((item, idx) => {
                const scale = item.origGrams > 0 ? item.estimatedGrams / item.origGrams : 1;
                return (
                  <div key={idx} className="p-3 rounded-xl border border-[var(--border-color)] space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={(e) =>
                            setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, selected: e.target.checked } : it)))
                          }
                          className="accent-[var(--accent)] w-4 h-4"
                        />
                        <span>{item.name}</span>
                      </label>
                      <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                        Estimate · {item.confidence} conf.
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[var(--text-muted)]">Portion (g):</span>
                        <input
                          type="number"
                          min={5}
                          max={2000}
                          value={item.estimatedGrams}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, estimatedGrams: Math.max(1, Number(e.target.value)) } : it))
                            )
                          }
                          className="w-20 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-mono-num"
                        />
                      </div>
                      <span className="font-mono-num text-[var(--text-primary)] font-semibold">
                        {round0(item.calories * scale)} kcal
                      </span>
                      <span className="font-mono-num text-[var(--text-muted)]">
                        P {round1(item.protein * scale)}g · C {round1(item.carbs * scale)}g · F {round1(item.fat * scale)}g
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <SubmitButton type="button" fullWidth icon={<Check className="w-4 h-4" />} onClick={handleConfirmLog}>
              Confirm &amp; Add Selected Estimates
            </SubmitButton>
          </div>
        )}
      </div>
    </Modal>
  );
};
