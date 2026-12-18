'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Order } from '@/types';
import { AdminShell } from '@/components/AdminShell';
import { BouncingDots } from '@/components/BouncingDots';
import toast from 'react-hot-toast';
import { Clock, ExternalLink, RefreshCw, ChevronDown } from 'lucide-react';

const ORDER_STATUSES: Order['status'][] = [
  'Pending',
  'Baking',
  'Out for Delivery',
  'Completed',
  'Cancelled',
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | Order['status']>('All');
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (data) setOrders(data as Order[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchOrders();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchOrders]);

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    const payload: Partial<Order> = { status };
    if (status === 'Completed') payload.delivered_at = new Date().toISOString();
    const { error } = await supabase.from('orders').update(payload).eq('id', orderId);
    if (error) {
      toast.error('Failed to update status');
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    toast.success(`Order marked as ${status}`);
  };

  const updateEstimatedDays = async (orderId: string, days: number) => {
    const { error } = await supabase
      .from('orders')
      .update({ estimated_days: days })
      .eq('id', orderId);
    if (error) {
      toast.error('Failed to update delivery days');
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, estimated_days: days } : o))
    );
    toast.success(`Estimated delivery updated to ${days} day(s)`);
  };

  const visibleOrders =
    statusFilter === 'All' ? orders : orders.filter((o) => o.status === statusFilter);

  return (
    <AdminShell
      title="Orders Management"
      subtitle="Update baking status, delivery timelines & message customers on WhatsApp"
      actions={
        <button
          type="button"
          onClick={fetchOrders}
          className="btn-tactile p-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] bg-white dark:bg-[#191513]"
          title="Refresh orders"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      }
    >
      <div className="md:hidden relative w-full">
        <label htmlFor="admin-orders-status" className="sr-only">
          Filter Orders by Status
        </label>
        <select
          id="admin-orders-status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | Order['status'])}
          className="w-full appearance-none pl-4 pr-10 py-3 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold text-[#1C1613] dark:text-[#F8F3EC] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/45"
        >
          <option value="All">Status: All Orders ({orders.length})</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              Status: {status} ({orders.filter((o) => o.status === status).length})
            </option>
          ))}
        </select>
        <ChevronDown className="w-4 h-4 text-[#8C7E73] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
      </div>

      <div className="hidden md:flex flex-wrap items-center gap-1.5 w-full">
        {(['All', ...ORDER_STATUSES] as const).map((status) => (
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

      {loading ? (
        <div className="py-10 flex justify-center">
          <BouncingDots size="md" tone="primary" label="Loading orders..." />
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-10 text-center text-sm text-[#6F6259] dark:text-stone-400">
          No orders found in this status.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => {
            const cleanPhone = (order.customer_phone || '').replace(/\D/g, '');
            const waMsg = encodeURIComponent(
              `Hello ${order.customer_name}! Your Nithya Bake Lab order *${order.order_code}* is currently *${order.status}* (Est. delivery: ${order.estimated_days || 2} day(s)).`
            );
            const waUrl = `https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}?text=${waMsg}`;

            return (
              <div
                key={order.id}
                className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-3 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="font-mono font-bold text-sm text-[#B47D22] dark:text-[#E2B35B]">
                      {order.order_code}
                    </span>
                    <p className="font-bold text-sm mt-0.5">
                      {order.customer_name} ·{' '}
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="text-[#6F6259] dark:text-stone-400 font-normal underline"
                      >
                        {order.customer_phone}
                      </a>
                    </p>
                    <p className="text-xs text-[#6F6259] dark:text-stone-400">
                      Address: {order.delivery_address || 'Pickup'}
                      {order.delivery_date ? ` · Date: ${order.delivery_date}` : ''}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-display font-extrabold text-base">₹{order.total_amount}</p>
                    <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                      {new Date(order.created_at).toLocaleDateString('en-IN')}
                    </p>
                    {cleanPhone && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline mt-1"
                      >
                        <ExternalLink className="w-3 h-3" /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <div className="text-xs text-[#4C413A] dark:text-stone-300 bg-[#FBF8F3] dark:bg-[#231D1A] p-3.5 rounded-2xl space-y-1">
                  {order.items?.map((item, idx) => (
                    <p key={idx}>
                      • {item.name} ({item.weight}) × {item.qty} — ₹{item.price * item.qty}
                    </p>
                  ))}
                  {order.cake_message && (
                    <p className="pt-1 text-[#BE2E50] dark:text-rose-400 font-medium">
                      Message on cake: &ldquo;{order.cake_message}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0E7DC] dark:border-[#29221E]">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-[#6F6259] dark:text-stone-400">
                      Status:
                    </label>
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
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#C89236]" />
                    <label className="text-xs font-medium text-[#6F6259] dark:text-stone-400">
                      Delivery in:
                    </label>
                    <select
                      value={order.estimated_days || 2}
                      onChange={(e) => updateEstimatedDays(order.id, Number(e.target.value))}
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
    </AdminShell>
  );
}
