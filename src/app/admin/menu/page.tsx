'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Cake } from '@/types';
import { AdminShell } from '@/components/AdminShell';
import { BouncingDots } from '@/components/BouncingDots';
import { CakeFormModal } from '@/components/CakeFormModal';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';

const FALLBACK_CAKE_IMAGE =
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&q=80';

export default function AdminMenuPage() {
  const [cakes, setCakes] = useState<Cake[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [modalCake, setModalCake] = useState<Cake | null | undefined>(undefined);

  const fetchMenu = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('cakes')
        .select('*')
        .order('created_at', { ascending: false });
      if (data) setCakes(data as Cake[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchMenu();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchMenu]);

  const toggleAvailability = async (cake: Cake) => {
    const next = !cake.is_available;
    const { error } = await supabase
      .from('cakes')
      .update({ is_available: next })
      .eq('id', cake.id);
    if (error) return;
    setCakes((prev) => prev.map((c) => (c.id === cake.id ? { ...c, is_available: next } : c)));
    toast.success(next ? 'Marked In Stock' : 'Marked Unavailable');
  };

  const deleteCake = async (id: string) => {
    const { error } = await supabase.from('cakes').delete().eq('id', id);
    if (error) {
      toast.error('Failed to delete cake');
      return;
    }
    setCakes((prev) => prev.filter((c) => c.id !== id));
    setConfirmDeleteId(null);
    toast.success('Cake deleted');
  };

  return (
    <AdminShell
      title="Menu & Pricing"
      subtitle="Upload cake photos, set descriptions & dynamic weight-based pricing"
      actions={
        <>
          <button
            type="button"
            onClick={fetchMenu}
            className="btn-tactile p-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] bg-white dark:bg-[#191513]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setModalCake(null)}
            className="btn-tactile btn-shine inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Cake
          </button>
        </>
      }
    >
      {loading ? (
        <div className="py-10 flex justify-center">
          <BouncingDots size="md" tone="primary" label="Loading cake catalog..." />
        </div>
      ) : cakes.length === 0 ? (
        <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg">No cakes in menu yet</p>
          <button
            type="button"
            onClick={() => setModalCake(null)}
            className="btn-tactile btn-shine px-5 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
          >
            + Add Your First Cake
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cakes.map((cake) => (
            <div
              key={cake.id}
              className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-4 flex gap-3.5 items-start shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cake.image_url || FALLBACK_CAKE_IMAGE}
                alt={cake.name}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_CAKE_IMAGE;
                }}
                className="w-22 h-22 rounded-2xl object-cover shrink-0 bg-[#F2EAE0]"
              />
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-[10px] font-bold text-[#B47D22] dark:text-[#E2B35B] uppercase">
                  {cake.category}
                </p>
                <p className="font-bold text-sm truncate">{cake.name}</p>
                <div className="flex flex-wrap gap-1">
                  {(cake.weight_options?.length
                    ? cake.weight_options
                    : [{ label: '0.5 kg', multiplier: 1, price: cake.price }]
                  ).map((opt) => (
                    <span
                      key={opt.label}
                      className="px-2 py-0.5 rounded-md bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#2C2420] text-[10px] font-bold"
                    >
                      {opt.label}: ₹{opt.price ?? Math.round(cake.price * opt.multiplier)}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => toggleAvailability(cake)}
                    className={`btn-tactile px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                      cake.is_available
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                    }`}
                  >
                    {cake.is_available ? 'In Stock' : 'Unavailable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalCake(cake)}
                    aria-label={`Edit ${cake.name}`}
                    className="btn-tactile p-1.5 rounded-lg border border-[#E8DFD3] dark:border-[#2C2420]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {confirmDeleteId === cake.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => deleteCake(cake.id)}
                        className="btn-tactile px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-tactile px-2 py-1 rounded-lg border border-[#E8DFD3] dark:border-[#2C2420] text-[10px] font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(cake.id)}
                      aria-label={`Delete ${cake.name}`}
                      className="btn-tactile p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalCake !== undefined && (
        <CakeFormModal
          cake={modalCake}
          onClose={() => setModalCake(undefined)}
          onSaved={() => void fetchMenu()}
        />
      )}
    </AdminShell>
  );
}
