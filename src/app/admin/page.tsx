'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Cake, Order } from '@/types';
import { AdminShell } from '@/components/AdminShell';
import { AnalyticsPanel } from '@/components/AnalyticsPanel';
import { BouncingDots } from '@/components/BouncingDots';
import { RefreshCw, ArrowRight, Package, Users, Tag, CakeSlice } from 'lucide-react';

export default function AdminAnalyticsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [cakes, setCakes] = useState<Cake[]>([]);
  const [usersCount, setUsersCount] = useState(0);
  const [offersCount, setOffersCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, cakesRes, usersRes, offersRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('cakes').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('offers').select('id', { count: 'exact', head: true }),
      ]);
      if (ordersRes.data) setOrders(ordersRes.data as Order[]);
      if (cakesRes.data) setCakes(cakesRes.data as Cake[]);
      setUsersCount(usersRes.count ?? 0);
      setOffersCount(offersRes.count ?? 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchOverview();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchOverview]);

  const pendingCount = orders.filter((o) => o.status === 'Pending' || o.status === 'Baking').length;

  return (
    <AdminShell
      title="Executive Admin Studio"
      subtitle="Live sales revenue, order trends & quick access to bakery operations"
      actions={
        <button
          type="button"
          onClick={fetchOverview}
          className="btn-tactile p-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] bg-white dark:bg-[#191513]"
          title="Refresh analytics"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      }
    >
      {loading && (
        <div className="py-4 flex justify-center">
          <BouncingDots size="md" tone="primary" label="Loading live analytics..." />
        </div>
      )}

      {/* Quick Jump Cards to Dedicated Admin Sub-Pages */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Link
          href="/admin/orders"
          className="btn-tactile bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-4 flex items-center justify-between gap-2 hover:border-[#C89236]/60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-[#BE2E50] flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-xs truncate">Orders Queue</p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                {pendingCount} active
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8C7E73] shrink-0" />
        </Link>

        <Link
          href="/admin/menu"
          className="btn-tactile bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-4 flex items-center justify-between gap-2 hover:border-[#C89236]/60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-[#B47D22] flex items-center justify-center shrink-0">
              <CakeSlice className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-xs truncate">Cake Menu</p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                {cakes.length} items
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8C7E73] shrink-0" />
        </Link>

        <Link
          href="/admin/offers"
          className="btn-tactile bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-4 flex items-center justify-between gap-2 hover:border-[#C89236]/60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-xs truncate">Promo Offers</p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                {offersCount} codes
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8C7E73] shrink-0" />
        </Link>

        <Link
          href="/admin/users"
          className="btn-tactile bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-4 flex items-center justify-between gap-2 hover:border-[#C89236]/60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#1C1613] text-[#F4D084] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-xs truncate">Users & Bakers</p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                {usersCount} accounts
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8C7E73] shrink-0" />
        </Link>
      </div>

      <AnalyticsPanel mode="admin" orders={orders} cakes={cakes} />
    </AdminShell>
  );
}
