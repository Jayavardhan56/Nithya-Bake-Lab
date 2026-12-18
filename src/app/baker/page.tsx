'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { Cake, Order } from '@/types';
import { AppShell } from '@/components/AppShell';
import { AnalyticsPanel } from '@/components/AnalyticsPanel';
import { BouncingDots, PageLoader } from '@/components/BouncingDots';
import { CakeFormModal } from '@/components/CakeFormModal';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  ChefHat,
  BarChart3,
  Package,
  CakeSlice,
  Clock,
  RefreshCw,
  ExternalLink,
  Plus,
  Pencil,
  Lock,
  ChevronDown,
} from 'lucide-react';

const FALLBACK_CAKE_IMAGE =
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&q=80';

const ORDER_STATUSES: Order['status'][] = [
  'Pending',
  'Baking',
  'Out for Delivery',
  'Completed',
  'Cancelled',
];

type BakerTab = 'analytics' | 'queue' | 'menu';

export default function BakerStudioPage() {
  const { user, role, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<BakerTab>('analytics');
  const [statusFilter, setStatusFilter] = useState<'Active' | 'All' | Order['status']>('Active');

  const [orders, setOrders] = useState<Order[]>([]);
  const [cakes, setCakes] = useState<Cake[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [modalCake, setModalCake] = useState<Cake | null | undefined>(undefined);

  const isAuthorized = !!user && (role === 'baker' || role === 'admin');

  const fetchBakerData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ordersRes, cakesRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('cakes').select('*').order('created_at', { ascending: false }),
      ]);
      if (ordersRes.data) setOrders(ordersRes.data as Order[]);
      if (cakesRes.data) setCakes(cakesRes.data as Cake[]);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthorized) return;
    const timer = setTimeout(() => {
      void fetchBakerData();
    }, 0);
    return () => clearTimeout(timer);
  }, [isAuthorized, fetchBakerData]);

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    const payload: Partial<Order> = { status };
    if (status === 'Completed') payload.delivered_at = new Date().toISOString();
    const { error } = await supabase.from('orders').update(payload).eq('id', orderId);
    if (error) {
      toast.error('Failed to update status');
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    toast.success(`Order updated to ${status}`);
  };

  const updateEstimatedDays = async (orderId: string, days: number) => {
    const { error } = await supabase
      .from('orders')
      .update({ estimated_days: days })
      .eq('id', orderId);
    if (error) {
      toast.error('Failed to update delivery estimate');
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, estimated_days: days } : o))
    );
    toast.success(`Delivery estimate set to ${days} day(s)`);
  };

  const toggleAvailability = async (cake: Cake) => {
    const next = !cake.is_available;
    const { error } = await supabase
      .from('cakes')
      .update({ is_available: next })
      .eq('id', cake.id);
    if (error) {
      toast.error('Could not update stock status');
      return;
    }
    setCakes((prev) => prev.map((c) => (c.id === cake.id ? { ...c, is_available: next } : c)));
    toast.success(next ? 'Marked In Stock' : 'Marked Unavailable');
  };

  if (authLoading) {
    return (
      <AppShell>
        <PageLoader title="Opening Baker Studio..." />
      </AppShell>
    );
  }

  if (!isAuthorized) {
    return (
      <AppShell>
        <div className="min-h-[75vh] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-8 text-center shadow-lg space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-[#B47D22] dark:text-[#E2B35B] flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="font-display text-2xl font-bold">Baker Studio Access</h1>
            <p className="text-xs text-[#6F6259] dark:text-stone-400 leading-relaxed">
              This workspace is reserved for Nithya Bake Lab bakers and admins. Please sign in with your staff account.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="btn-tactile btn-shine px-5 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
              >
                Staff Login
              </Link>
              <Link
                href="/"
                className="btn-tactile px-5 py-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold"
              >
                Back to Menu
              </Link>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const filteredOrders =
    statusFilter === 'All'
      ? orders
      : statusFilter === 'Active'
        ? orders.filter((o) => o.status !== 'Completed' && o.status !== 'Cancelled')
        : orders.filter((o) => o.status === statusFilter);

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#1C1613] dark:bg-[#C89236]/20 text-[#F4D084] flex items-center justify-center">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">Baker Coordination Studio</h1>
              <p className="text-xs text-[#6F6259] dark:text-stone-400">
                Track baking queue, delivery estimates, cake stock & dynamic weight pricing
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchBakerData}
              className="btn-tactile p-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] bg-white dark:bg-[#191513]"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setModalCake(null)}
              className="btn-tactile btn-shine inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
            >
              <Plus className="w-4 h-4" /> Add Cake
            </button>
          </div>
        </div>

        {/* STUDIO VIEW SWITCHER: Clean Dropdown on Mobile, Tabs on Desktop */}
        <div className="md:hidden relative w-full">
          <label htmlFor="baker-tab-select" className="sr-only">
            Select Baker Studio Section
          </label>
          <select
            id="baker-tab-select"
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value as BakerTab)}
            className="w-full appearance-none pl-4 pr-10 py-3 rounded-2xl bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] text-xs font-extrabold shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/50"
          >
            <option value="analytics">Kitchen Analytics</option>
            <option value="queue">Bake Queue ({orders.length})</option>
            <option value="menu">Menu &amp; Stock ({cakes.length})</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#F4D084] dark:text-[#110E0D] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
        </div>

        <div className="hidden md:flex flex-wrap gap-2 w-full">
          {(
            [
              { id: 'analytics', label: 'Kitchen Analytics', icon: BarChart3 },
              { id: 'queue', label: `Bake Queue (${orders.length})`, icon: Package },
              { id: 'menu', label: `Menu & Stock (${cakes.length})`, icon: CakeSlice },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`btn-tactile shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] shadow-sm'
                    : 'bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-[#6F6259] dark:text-stone-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" /> {tab.label}
              </button>
            );
          })}
        </div>

        {loadingData && (
          <div className="py-4 flex justify-center">
            <BouncingDots size="md" tone="primary" label="Syncing kitchen board..." />
          </div>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsPanel mode="baker" orders={orders} cakes={cakes} />
        )}

        {activeTab === 'queue' && (
          <div className="space-y-4">
            {/* Status Filter: Clean Dropdown on Mobile, Wrapped Pills on Desktop */}
            <div className="md:hidden relative w-full">
              <label htmlFor="baker-status-filter" className="sr-only">
                Filter Orders by Status
              </label>
              <select
                id="baker-status-filter"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'Active' | 'All' | Order['status'])
                }
                className="w-full appearance-none pl-4 pr-10 py-3 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold text-[#1C1613] dark:text-[#F8F3EC] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/45"
              >
                <option value="Active">
                  Filter: Active Orders (
                  {orders.filter((o) => o.status !== 'Completed' && o.status !== 'Cancelled').length}
                  )
                </option>
                <option value="All">Filter: All Orders ({orders.length})</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    Filter: {status} ({orders.filter((o) => o.status === status).length})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#8C7E73] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>

            <div className="hidden md:flex flex-wrap items-center gap-1.5 w-full">
              {(['Active', 'All', ...ORDER_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`btn-tactile shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border ${
                    statusFilter === status
                      ? 'bg-[#BE2E50] text-white border-[#BE2E50]'
                      : 'bg-white dark:bg-[#191513] border-[#E8DFD3] dark:border-[#2C2420] text-[#6F6259] dark:text-stone-400'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-10 text-center text-sm text-[#6F6259] dark:text-stone-400">
                No orders matching this filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredOrders.map((order) => {
                  const waStatusMsg = encodeURIComponent(
                    `Hello ${order.customer_name}! Your Nithya Bake Lab order *${order.order_code}* is currently *${order.status}* (Est. delivery: ${order.estimated_days || 2} day(s)).`
                  );
                  const cleanPhone = (order.customer_phone || '').replace(/\D/g, '');
                  const waCustomerUrl = `https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}?text=${waStatusMsg}`;

                  return (
                    <div
                      key={order.id}
                      className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-3 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-mono font-bold text-sm text-[#B47D22] dark:text-[#E2B35B]">
                            {order.order_code}
                          </span>
                          <p className="font-bold text-sm mt-0.5">{order.customer_name}</p>
                          <p className="text-xs text-[#6F6259] dark:text-stone-400">
                            {order.delivery_address || 'Pickup'}
                            {order.delivery_date ? ` · Due: ${order.delivery_date}` : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display font-extrabold text-base">
                            ₹{order.total_amount}
                          </p>
                          {cleanPhone && (
                            <a
                              href={waCustomerUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline mt-1"
                            >
                              <ExternalLink className="w-3 h-3" /> WhatsApp Customer
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="text-xs bg-[#FBF8F3] dark:bg-[#231D1A] p-3.5 rounded-2xl space-y-1">
                        {order.items?.map((item, idx) => (
                          <p key={idx}>
                            • {item.name} ({item.weight}) × {item.qty}
                          </p>
                        ))}
                        {order.cake_message && (
                          <p className="pt-1 text-[#BE2E50] dark:text-rose-400 font-semibold">
                            Cake Message: &ldquo;{order.cake_message}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0E7DC] dark:border-[#29221E]">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            updateOrderStatus(order.id, e.target.value as Order['status'])
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-xs font-bold"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#C89236]" />
                          <select
                            value={order.estimated_days || 2}
                            onChange={(e) =>
                              updateEstimatedDays(order.id, Number(e.target.value))
                            }
                            className="px-3 py-1.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-xs font-bold"
                          >
                            {[1, 2, 3, 4, 5, 7].map((d) => (
                              <option key={d} value={d}>
                                {d} day{d > 1 ? 's' : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'menu' && (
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
                  className="w-20 h-20 rounded-2xl object-cover shrink-0 bg-[#F2EAE0]"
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
                  <div className="flex items-center gap-2 pt-1">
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
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalCake !== undefined && (
        <CakeFormModal
          cake={modalCake}
          onClose={() => setModalCake(undefined)}
          onSaved={() => void fetchBakerData()}
        />
      )}
    </AppShell>
  );
}
