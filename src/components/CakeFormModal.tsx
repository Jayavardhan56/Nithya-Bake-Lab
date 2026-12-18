'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Cake, WeightOption } from '@/types';
import { BouncingDots } from './BouncingDots';
import toast from 'react-hot-toast';
import { X, Upload, Plus, Trash2, Sparkles, Image as ImageIcon } from 'lucide-react';

const DEFAULT_CATEGORIES = [
  'Engagement',
  "Men's Cake",
  'Boss Baby',
  'Karate Theme',
  'Astronaut Theme',
  'Tailor Theme',
  'Anniversary',
  'Birthday',
  'Cupcakes',
];

interface WeightTierDraft {
  label: string;
  price: number;
}

interface CakeFormModalProps {
  cake: Cake | null;
  onClose: () => void;
  onSaved: () => void;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 800;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.78);
}

function buildInitialTiers(cake: Cake | null): WeightTierDraft[] {
  if (cake?.weight_options && cake.weight_options.length > 0) {
    return cake.weight_options.map((opt) => ({
      label: opt.label,
      price: opt.price ?? Math.round(cake.price * opt.multiplier),
    }));
  }
  const base = cake?.price ?? 699;
  return [
    { label: '0.5 kg', price: base },
    { label: '1 kg', price: Math.round(base * 1.85) },
    { label: '1.5 kg', price: Math.round(base * 2.7) },
  ];
}

export function CakeFormModal({ cake, onClose, onSaved }: CakeFormModalProps) {
  const [name, setName] = useState(cake?.name || '');
  const [description, setDescription] = useState(cake?.description || '');
  const [category, setCategory] = useState(cake?.category || 'Engagement');
  const [imageUrl, setImageUrl] = useState(cake?.image_url || '');
  const [isBestseller, setIsBestseller] = useState(cake?.is_bestseller ?? false);
  const [isAvailable, setIsAvailable] = useState(cake?.is_available ?? true);
  const [isEggless, setIsEggless] = useState(cake?.is_eggless ?? true);
  const [tiers, setTiers] = useState<WeightTierDraft[]>(() => buildInitialTiers(cake));

  const categoryOptions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...(cake?.category ? [cake.category] : [])])
  );

  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (JPG, PNG, WebP).');
      return;
    }

    setUploadingImg(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const filePath = `cakes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('cake-images')
        .upload(filePath, file, { upsert: true });

      if (!uploadErr) {
        const { data: pub } = supabase.storage.from('cake-images').getPublicUrl(filePath);
        if (pub?.publicUrl) {
          setImageUrl(pub.publicUrl);
          toast.success('Cake photo uploaded!');
          return;
        }
      }

      // Fallback: compress locally on client so photo upload works without extra storage bucket setup
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
      toast.success('Cake photo ready!');
    } catch {
      toast.error('Could not process image. Try pasting an image URL.');
    } finally {
      setUploadingImg(false);
    }
  };

  const addTier = () => {
    const last = tiers[tiers.length - 1];
    const nextWeight = tiers.length === 0 ? '0.5 kg' : `${(tiers.length + 1) * 0.5} kg`;
    const nextPrice = last ? Math.round(last.price * 1.45) : 699;
    setTiers((prev) => [...prev, { label: nextWeight, price: nextPrice }]);
  };

  const updateTier = (idx: number, field: keyof WeightTierDraft, value: string | number) => {
    setTiers((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, [field]: value } : t))
    );
  };

  const removeTier = (idx: number) => {
    if (tiers.length <= 1) {
      toast.error('Keep at least one weight & price option.');
      return;
    }
    setTiers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleBasePriceChange = (idx: number, newPrice: number) => {
    if (idx === 0 && tiers.length > 1) {
      // Optionally keep base updated; let user edit other tiers directly
      updateTier(idx, 'price', newPrice);
    } else {
      updateTier(idx, 'price', newPrice);
    }
  };

  const autoScaleFromFirst = () => {
    const base = Number(tiers[0]?.price) || 699;
    setTiers([
      { label: '0.5 kg', price: base },
      { label: '1 kg', price: Math.round(base * 1.85) },
      { label: '1.5 kg', price: Math.round(base * 2.7) },
      { label: '2 kg', price: Math.round(base * 3.5) },
    ]);
    toast.success('Weight prices auto-scaled from 0.5 kg base!');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Cake name is required');
      return;
    }

    const cleanTiers = tiers
      .map((t) => ({ label: t.label.trim(), price: Math.max(1, Number(t.price) || 0) }))
      .filter((t) => t.label.length > 0 && t.price > 0);

    if (cleanTiers.length === 0) {
      toast.error('Add at least one valid weight and price.');
      return;
    }

    const basePrice = cleanTiers[0].price;
    const weightOptions: WeightOption[] = cleanTiers.map((t) => ({
      label: t.label,
      multiplier: Number((t.price / basePrice).toFixed(4)),
      price: t.price,
    }));

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        category,
        price: basePrice,
        weight_options: weightOptions,
        image_url: imageUrl.trim() || null,
        is_bestseller: isBestseller,
        is_available: isAvailable,
        is_eggless: isEggless,
      };

      if (cake?.id) {
        const { error } = await supabase.from('cakes').update(payload).eq('id', cake.id);
        if (error) {
          toast.error(error.message || 'Failed to update cake');
          return;
        }
        toast.success('Cake updated!');
      } else {
        const { error } = await supabase.from('cakes').insert({
          ...payload,
          rating: 5.0,
          reviews_count: 0,
        });
        if (error) {
          toast.error(error.message || 'Failed to add cake');
          return;
        }
        toast.success('New cake added to menu!');
      }

      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#191513] w-full max-w-xl rounded-t-3xl sm:rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] flex flex-col max-h-[90dvh] overflow-hidden shadow-2xl animate-drawer-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-3.5 border-b border-[#E8DFD3] dark:border-[#2C2420] shrink-0">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-lg sm:text-xl truncate">
              {cake ? 'Edit Cake Details' : 'Add New Cake'}
            </h3>
            <p className="text-xs text-[#6F6259] dark:text-stone-400">
              Upload photo, set description & dynamic price per cake weight
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="btn-tactile w-9 h-9 flex items-center justify-center rounded-full bg-[#F2EAE0] dark:bg-[#26201D] hover:bg-stone-200 dark:hover:bg-stone-800 shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4"
        >
          {/* Image Upload & Live Preview */}
          <div className="flex flex-col sm:flex-row gap-4 items-center p-3.5 rounded-2xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26]">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-[#EDE4D8] dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] flex items-center justify-center shrink-0">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt="Cake preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="w-7 h-7 text-[#8C7E73]" />
              )}
            </div>

            <div className="flex-1 w-full space-y-2">
              <label className="btn-tactile inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold cursor-pointer">
                {uploadingImg ? (
                  <BouncingDots size="sm" tone="gold" label="Uploading..." />
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Cake Photo</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>

              <input
                type="text"
                placeholder="Or paste image URL..."
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs"
              />
            </div>
          </div>

          {/* Cake Name & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#6F6259] dark:text-stone-400">
                Cake Name *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. Belgian Chocolate Truffle"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#6F6259] dark:text-stone-400">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cake Description */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#6F6259] dark:text-stone-400">
              Cake Description
            </label>
            <textarea
              rows={2}
              placeholder="Describe sponge flavor, frosting, fillings & custom decoration..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm"
            />
          </div>

          {/* Dynamic Weight & Price Builder */}
          <div className="space-y-2.5 p-4 rounded-2xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold">Weight & Dynamic Pricing</p>
                <p className="text-[10px] text-[#6F6259] dark:text-stone-400">
                  Customers tap weights on the card to update price live
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={autoScaleFromFirst}
                  className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-[#8B5D14] dark:text-amber-300 text-[10px] font-bold"
                >
                  <Sparkles className="w-3 h-3" /> Auto-Scale
                </button>
                <button
                  type="button"
                  onClick={addTier}
                  className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1C1613] text-[#F4D084] text-[10px] font-bold"
                >
                  <Plus className="w-3 h-3" /> Add Weight
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {tiers.map((tier, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    required
                    type="text"
                    placeholder="Weight (e.g. 0.5 kg)"
                    value={tier.label}
                    onChange={(e) => updateTier(idx, 'label', e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-semibold"
                  />
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#6F6259]">
                      ₹
                    </span>
                    <input
                      required
                      type="number"
                      min={1}
                      placeholder="Price"
                      value={tier.price}
                      onChange={(e) => handleBasePriceChange(idx, Number(e.target.value))}
                      className="w-full pl-7 pr-3 py-2 rounded-xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTier(idx)}
                    aria-label="Remove weight option"
                    className="btn-tactile p-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isEggless}
                onChange={(e) => setIsEggless(e.target.checked)}
              />
              100% Eggless
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isBestseller}
                onChange={(e) => setIsBestseller(e.target.checked)}
              />
              Bestseller Badge
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
              In Stock
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || uploadingImg}
            className="btn-tactile btn-shine w-full py-3.5 rounded-2xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] font-extrabold text-sm flex items-center justify-center shadow-lg disabled:opacity-70"
          >
            {saving ? (
              <BouncingDots size="sm" tone="gold" label="Saving cake..." />
            ) : cake ? (
              'Save Cake Changes'
            ) : (
              'Publish Cake to Menu'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
