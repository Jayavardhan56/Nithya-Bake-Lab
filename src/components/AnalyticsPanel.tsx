'use client';

import { useMemo, useState } from 'react';
import { Cake, Order } from '@/types';
import { TrendingUp, ShoppingBag, CheckCircle2, Flame, IndianRupee } from 'lucide-react';

type Timeframe = 'weekly' | 'monthly' | 'yearly';

interface AnalyticsPanelProps {
  mode: 'admin' | 'baker';
  orders: Order[];
  cakes: Cake[];
}

interface BucketPoint {
  label: string;
  revenue: number;
  ordersCount: number;
}

export function AnalyticsPanel({ mode, orders, cakes }: AnalyticsPanelProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>('monthly');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const nonCancelled = useMemo(
    () => orders.filter((o) => o.status !== 'Cancelled'),
    [orders]
  );

  const kpis = useMemo(() => {
    const totalRevenue = nonCancelled.reduce((s, o) => s + (o.total_amount || 0), 0);
    const completed = orders.filter((o) => o.status === 'Completed');
    const activeQueue = orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Baking'
    );
    const outForDelivery = orders.filter((o) => o.status === 'Out for Delivery');
    const avgOrder =
      nonCancelled.length > 0 ? Math.round(totalRevenue / nonCancelled.length) : 0;
    const completionRate =
      orders.length > 0 ? Math.round((completed.length / orders.length) * 100) : 0;

    return {
      totalRevenue,
      totalOrders: orders.length,
      avgOrder,
      completionRate,
      activeQueueCount: activeQueue.length,
      outForDeliveryCount: outForDelivery.length,
      completedCount: completed.length,
    };
  }, [orders, nonCancelled]);

  const series = useMemo<BucketPoint[]>(() => {
    const now = new Date();

    if (timeframe === 'weekly') {
      const points: BucketPoint[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
        const dayOrders = nonCancelled.filter((o) => o.created_at?.slice(0, 10) === key);
        points.push({
          label,
          revenue: dayOrders.reduce((s, o) => s + (o.total_amount || 0), 0),
          ordersCount: dayOrders.length,
        });
      }
      return points;
    }

    if (timeframe === 'monthly') {
      const points: BucketPoint[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-IN', { month: 'short' });
        const monthOrders = nonCancelled.filter((o) => o.created_at?.slice(0, 7) === ym);
        points.push({
          label,
          revenue: monthOrders.reduce((s, o) => s + (o.total_amount || 0), 0),
          ordersCount: monthOrders.length,
        });
      }
      return points;
    }

    // Yearly (last 4 years)
    const points: BucketPoint[] = [];
    for (let i = 3; i >= 0; i--) {
      const yr = String(now.getFullYear() - i);
      const yrOrders = nonCancelled.filter((o) => o.created_at?.slice(0, 4) === yr);
      points.push({
        label: yr,
        revenue: yrOrders.reduce((s, o) => s + (o.total_amount || 0), 0),
        ordersCount: yrOrders.length,
      });
    }
    return points;
  }, [nonCancelled, timeframe]);

  const maxRev = Math.max(1, ...series.map((p) => p.revenue));
  const maxOrd = Math.max(1, ...series.map((p) => p.ordersCount));

  const statusBreakdown = useMemo(() => {
    const statuses: Order['status'][] = [
      'Pending',
      'Baking',
      'Out for Delivery',
      'Completed',
      'Cancelled',
    ];
    return statuses.map((s) => ({
      status: s,
      count: orders.filter((o) => o.status === s).length,
    }));
  }, [orders]);

  const topCakes = useMemo(() => {
    const counts = new Map<string, { qty: number; revenue: number }>();
    for (const ord of nonCancelled) {
      for (const item of ord.items || []) {
        const prev = counts.get(item.name) || { qty: 0, revenue: 0 };
        counts.set(item.name, {
          qty: prev.qty + item.qty,
          revenue: prev.revenue + item.price * item.qty,
        });
      }
    }
    return Array.from(counts.entries())
      .map(([name, val]) => ({ name, ...val }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 4);
  }, [nonCancelled]);

  return (
    <div className="space-y-6">
      {/* KPI GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {mode === 'admin' ? (
          <>
            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-[#6F6259] dark:text-stone-400">
                <span>Total Revenue</span>
                <IndianRupee className="w-4 h-4 text-[#C89236]" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold">
                ₹{kpis.totalRevenue.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                Across {nonCancelled.length} active orders
              </p>
            </div>

            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-[#6F6259] dark:text-stone-400">
                <span>Total Orders</span>
                <ShoppingBag className="w-4 h-4 text-[#BE2E50]" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold">{kpis.totalOrders}</p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                {kpis.activeQueueCount} currently in kitchen
              </p>
            </div>

            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-[#6F6259] dark:text-stone-400">
                <span>Avg Order Value</span>
                <TrendingUp className="w-4 h-4 text-[#C89236]" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold">₹{kpis.avgOrder}</p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">Per celebration order</p>
            </div>

            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-[#6F6259] dark:text-stone-400">
                <span>Completion Rate</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold">
                {kpis.completionRate}%
              </p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                {kpis.completedCount} orders delivered
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-[#6F6259] dark:text-stone-400">
                <span>Active Bake Queue</span>
                <Flame className="w-4 h-4 text-[#BE2E50]" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold">
                {kpis.activeQueueCount}
              </p>
              <p className="text-[11px] text-[#B47D22] dark:text-[#E2B35B] font-semibold">
                Pending & Baking now
              </p>
            </div>

            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-[#6F6259] dark:text-stone-400">
                <span>Out for Delivery</span>
                <ShoppingBag className="w-4 h-4 text-[#C89236]" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold">
                {kpis.outForDeliveryCount}
              </p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">Dispatched orders</p>
            </div>

            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-[#6F6259] dark:text-stone-400">
                <span>Delivered Orders</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold">
                {kpis.completedCount}
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                {kpis.completionRate}% fulfillment
              </p>
            </div>

            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-[#6F6259] dark:text-stone-400">
                <span>Kitchen Value</span>
                <IndianRupee className="w-4 h-4 text-[#C89236]" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold">
                ₹{kpis.totalRevenue.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                Across {cakes.length} menu cakes
              </p>
            </div>
          </>
        )}
      </div>

      {/* REVENUE & ORDER TRENDS CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 min-w-0 bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-lg">
                {mode === 'admin' ? 'Sales Revenue & Order Trends' : 'Bake Output & Order Volume'}
              </h3>
              <p className="text-xs text-[#6F6259] dark:text-stone-400">
                Interactive {timeframe} breakdown (hover or tap bars for details)
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#2C2420]">
              {(['weekly', 'monthly', 'yearly'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => {
                    setTimeframe(tf);
                    setHoveredIdx(null);
                  }}
                  className={`btn-tactile px-3 py-1.5 rounded-xl text-xs font-bold capitalize ${
                    timeframe === tf
                      ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] shadow-sm'
                      : 'text-[#6F6259] dark:text-stone-400'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Dual Bar Chart */}
          <div className="pt-4">
            <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 border-b border-[#E8DFD3] dark:border-[#2C2420] pb-2">
              {series.map((pt, idx) => {
                const revHeight = pt.revenue > 0 ? Math.max(12, Math.round((pt.revenue / maxRev) * 100)) : 4;
                const ordHeight =
                  pt.ordersCount > 0 ? Math.max(12, Math.round((pt.ordersCount / maxOrd) * 100)) : 4;
                const isActive = hoveredIdx === idx;

                return (
                  <div
                    key={pt.label}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => setHoveredIdx(idx === hoveredIdx ? null : idx)}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-2 relative cursor-pointer group"
                  >
                    {isActive && (
                      <div className="absolute -top-2 z-10 px-2.5 py-1.5 rounded-xl bg-[#1C1613] text-[#F8F3EC] text-[10px] font-bold shadow-lg whitespace-nowrap pointer-events-none">
                        ₹{pt.revenue.toLocaleString('en-IN')} · {pt.ordersCount} ord
                      </div>
                    )}

                    <div className="w-full h-full flex items-end justify-center gap-1 sm:gap-1.5 px-1">
                      <div
                        style={{ height: `${revHeight}%` }}
                        className={`w-3 sm:w-5 rounded-t-lg transition-all duration-500 ${
                          isActive
                            ? 'bg-[#E2B35B]'
                            : 'bg-gradient-to-t from-[#C89236] to-[#E8C170] opacity-90 group-hover:opacity-100'
                        }`}
                        title={`Revenue: ₹${pt.revenue}`}
                      />
                      <div
                        style={{ height: `${ordHeight}%` }}
                        className={`w-2 sm:w-3.5 rounded-t-lg transition-all duration-500 ${
                          isActive
                            ? 'bg-[#BE2E50]'
                            : 'bg-[#BE2E50]/75 group-hover:bg-[#BE2E50]'
                        }`}
                        title={`Orders: ${pt.ordersCount}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2">
              {series.map((pt) => (
                <span
                  key={pt.label}
                  className="flex-1 text-center text-[11px] font-semibold text-[#6F6259] dark:text-stone-400"
                >
                  {pt.label}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-center gap-6 pt-4 text-xs text-[#6F6259] dark:text-stone-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#C89236]" /> Revenue (₹)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#BE2E50]" /> Orders Count
              </span>
            </div>
          </div>
        </div>

        {/* ORDER STATUS & TOP CAKES */}
        <div className="lg:col-span-4 min-w-0 space-y-5">
          <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-3.5 shadow-sm">
            <h3 className="font-display font-bold text-base">Order Pipeline</h3>
            <div className="space-y-2.5">
              {statusBreakdown.map((row) => {
                const pct =
                  orders.length > 0 ? Math.round((row.count / orders.length) * 100) : 0;
                return (
                  <div key={row.status} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold">{row.status}</span>
                      <span className="text-[#6F6259] dark:text-stone-400">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F2EAE0] dark:bg-[#26201D] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          row.status === 'Completed'
                            ? 'bg-emerald-500'
                            : row.status === 'Cancelled'
                              ? 'bg-stone-400'
                              : row.status === 'Out for Delivery'
                                ? 'bg-[#C89236]'
                                : 'bg-[#BE2E50]'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-3 shadow-sm">
            <h3 className="font-display font-bold text-base">Top Performing Cakes</h3>
            {topCakes.length === 0 ? (
              <p className="text-xs text-[#6F6259] dark:text-stone-400 py-2">
                Sales breakdown will appear here as orders are placed.
              </p>
            ) : (
              <div className="space-y-2.5">
                {topCakes.map((c, idx) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 border-b last:border-b-0 border-[#F0E7DC] dark:border-[#29221E]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-semibold truncate">{c.name}</span>
                    </div>
                    <span className="font-bold text-[#B47D22] dark:text-[#E2B35B] shrink-0">
                      ₹{c.revenue.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
