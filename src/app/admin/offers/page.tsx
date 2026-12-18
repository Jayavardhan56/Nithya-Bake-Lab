'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { PromoOffer } from '@/types';
import { AdminShell } from '@/components/AdminShell';
import { BouncingDots } from '@/components/BouncingDots';
import toast from 'react-hot-toast';
import { Trash2, RefreshCw } from 'lucide-react';

const EMPTY_OFFER_FORM = {
  code: '',
  title: '',
  subtitle: '',
  discount_percent: 10,
  min_order: 500,
  badge: 'SPECIAL OFFER',
  is_active: true,
};

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<PromoOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingOffer, setSavingOffer] = useState(false);
  const [offerForm, setOfferForm] = useState(EMPTY_OFFER_FORM);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('offers')
        .select('*')
        .order('created_at', { ascending: false });
      if (data) setOffers(data as PromoOffer[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchOffers();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchOffers]);

  const createOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerForm.code.trim() || !offerForm.title.trim()) {
      toast.error('Promo code and title are required');
      return;
    }
    setSavingOffer(true);
    try {
      const { error } = await supabase.from('offers').insert({
        code: offerForm.code.trim().toUpperCase(),
        title: offerForm.title.trim(),
        subtitle: offerForm.subtitle.trim() || null,
        discount_percent: Number(offerForm.discount_percent),
        min_order: Number(offerForm.min_order) || 0,
        badge: offerForm.badge.trim() || 'SPECIAL OFFER',
        is_active: offerForm.is_active,
      });
      if (error) {
        toast.error(error.message || 'Could not create offer.');
        return;
      }
      toast.success('Live offer published!');
      setOfferForm(EMPTY_OFFER_FORM);
      void fetchOffers();
    } finally {
      setSavingOffer(false);
    }
  };

  const toggleOfferActive = async (offer: PromoOffer) => {
    const next = !offer.is_active;
    const { error } = await supabase
      .from('offers')
      .update({ is_active: next })
      .eq('id', offer.id);
    if (error) return;
    setOffers((prev) => prev.map((o) => (o.id === offer.id ? { ...o, is_active: next } : o)));
    toast.success(next ? 'Offer activated' : 'Offer paused');
  };

  const deleteOffer = async (id: string) => {
    const { error } = await supabase.from('offers').delete().eq('id', id);
    if (error) {
      toast.error('Failed to delete offer');
      return;
    }
    setOffers((prev) => prev.filter((o) => o.id !== id));
    toast.success('Offer deleted');
  };

  return (
    <AdminShell
      title="Offers & Promo Codes"
      subtitle="Publish live festive discounts and promotional codes for customers"
      actions={
        <button
          type="button"
          onClick={fetchOffers}
          className="btn-tactile p-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] bg-white dark:bg-[#191513]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={createOffer}
          className="lg:col-span-5 min-w-0 bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-6 space-y-3.5 h-fit shadow-sm"
        >
          <h2 className="font-display font-bold text-lg">Create Live Offer</h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="text"
              placeholder="Code (e.g. SLICE10)"
              value={offerForm.code}
              onChange={(e) => setOfferForm((f) => ({ ...f, code: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-xs font-mono uppercase"
            />
            <input
              type="text"
              placeholder="Badge (e.g. FESTIVE)"
              value={offerForm.badge}
              onChange={(e) => setOfferForm((f) => ({ ...f, badge: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-xs"
            />
          </div>
          <input
            required
            type="text"
            placeholder="Offer Title *"
            value={offerForm.title}
            onChange={(e) => setOfferForm((f) => ({ ...f, title: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm"
          />
          <textarea
            rows={2}
            placeholder="Short description"
            value={offerForm.subtitle}
            onChange={(e) => setOfferForm((f) => ({ ...f, subtitle: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-[#6F6259] dark:text-stone-400">
                Discount %
              </label>
              <input
                required
                type="number"
                min={1}
                max={90}
                value={offerForm.discount_percent}
                onChange={(e) =>
                  setOfferForm((f) => ({ ...f, discount_percent: Number(e.target.value) }))
                }
                className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#6F6259] dark:text-stone-400">
                Min Order (₹)
              </label>
              <input
                required
                type="number"
                min={0}
                value={offerForm.min_order}
                onChange={(e) =>
                  setOfferForm((f) => ({ ...f, min_order: Number(e.target.value) }))
                }
                className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingOffer}
            className="btn-tactile btn-shine w-full py-3 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold flex items-center justify-center"
          >
            {savingOffer ? <BouncingDots size="sm" tone="gold" /> : 'Publish Live Offer'}
          </button>
        </form>

        <div className="lg:col-span-7 min-w-0 space-y-3">
          {loading ? (
            <div className="py-10 flex justify-center">
              <BouncingDots size="md" tone="primary" label="Loading offers..." />
            </div>
          ) : offers.length === 0 ? (
            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-10 text-center text-sm text-[#6F6259] dark:text-stone-400">
              No offers created yet. Add one on the left to display live on the storefront!
            </div>
          ) : (
            offers.map((offer) => (
              <div
                key={offer.id}
                className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 flex items-center justify-between gap-4 shadow-sm"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-[#1C1613] text-[#F4D084]">
                      {offer.code}
                    </span>
                    <span className="text-xs font-bold text-[#BE2E50] dark:text-rose-400">
                      {offer.discount_percent}% OFF · Min ₹{offer.min_order}
                    </span>
                  </div>
                  <p className="font-bold text-sm truncate">{offer.title}</p>
                  {offer.subtitle && (
                    <p className="text-xs text-[#6F6259] dark:text-stone-400 truncate">
                      {offer.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleOfferActive(offer)}
                    className={`btn-tactile px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                      offer.is_active
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                    }`}
                  >
                    {offer.is_active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteOffer(offer.id)}
                    className="btn-tactile p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
