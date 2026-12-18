'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { StoreStats } from '@/types';
import { AdminShell } from '@/components/AdminShell';
import { BouncingDots } from '@/components/BouncingDots';
import toast from 'react-hot-toast';
import { Check } from 'lucide-react';

export default function AdminSettingsPage() {
  const [stats, setStats] = useState<StoreStats>({
    id: 1,
    completed_cakes_count: 0,
    active_since: new Date().getFullYear().toString(),
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('store_stats')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (data) setStats(data as StoreStats);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchStats();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchStats]);

  const saveStats = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.from('store_stats').upsert(
        {
          id: 1,
          completed_cakes_count: Number(stats.completed_cakes_count),
          active_since: stats.active_since,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (error) {
        toast.error('Failed to save stats');
        return;
      }
      toast.success('Store stats updated live!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Store Stats & Settings"
      subtitle="Control live storefront counters displayed to customers"
    >
      {loading ? (
        <div className="py-10 flex justify-center">
          <BouncingDots size="md" tone="primary" label="Loading store settings..." />
        </div>
      ) : (
        <form
          onSubmit={saveStats}
          className="max-w-md bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-6 space-y-4 shadow-sm"
        >
          <h2 className="font-display font-bold text-lg">Live Home Page Counters</h2>
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#6F6259] dark:text-stone-400">
              Total Cakes Completed
            </label>
            <input
              type="number"
              value={stats.completed_cakes_count}
              onChange={(e) =>
                setStats((s) => ({ ...s, completed_cakes_count: Number(e.target.value) }))
              }
              className="w-full px-4 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#6F6259] dark:text-stone-400">
              Active Since (Year)
            </label>
            <input
              type="text"
              value={stats.active_since}
              onChange={(e) => setStats((s) => ({ ...s, active_since: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-tactile btn-shine inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold shadow-sm"
          >
            {saving ? (
              <BouncingDots size="sm" tone="gold" />
            ) : (
              <>
                <Check className="w-4 h-4" /> Save Changes
              </>
            )}
          </button>
        </form>
      )}
    </AdminShell>
  );
}
