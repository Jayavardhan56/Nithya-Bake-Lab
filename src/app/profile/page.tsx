'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { Order } from '@/types';
import { AppShell } from '@/components/AppShell';
import { BouncingDots, PageLoader } from '@/components/BouncingDots';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  LogOut,
  Clock,
  Star,
  Package,
  CheckCircle2,
  XCircle,
  Sparkles,
  ShieldCheck,
  ChefHat,
  MessageSquarePlus,
  Save,
  RefreshCw,
} from 'lucide-react';

const STATUS_STEPS: Order['status'][] = ['Pending', 'Baking', 'Out for Delivery', 'Completed'];

export default function ProfilePage() {
  const { user, profile, role, loading, signOut } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetchingOrders, setFetchingOrders] = useState(false);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [savingInstructionId, setSavingInstructionId] = useState<string | null>(null);
  const [instructionDraft, setInstructionDraft] = useState<Record<string, string>>({});
  const [ratingDraft, setRatingDraft] = useState<
    Record<string, { rating: number; comment: string }>
  >({});

  const fetchMyOrders = useCallback(async (userId: string) => {
    setFetchingOrders(true);
    try {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (data) setOrders(data as Order[]);
    } finally {
      setFetchingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    const timer = setTimeout(() => {
      void fetchMyOrders(user.id);
    }, 0);
    return () => clearTimeout(timer);
  }, [user?.id, fetchMyOrders]);

  const stats = useMemo(() => {
    const active = orders.filter(
      (o) => o.status !== 'Completed' && o.status !== 'Cancelled'
    ).length;
    const spent = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((s, o) => s + (o.total_amount || 0), 0);
    return { total: orders.length, active, spent };
  }, [orders]);

  const submitReview = async (order: Order) => {
    const draft = ratingDraft[order.id] || { rating: 5, comment: '' };
    if (!draft.comment.trim()) {
      toast.error('Please write a short review.');
      return;
    }

    setSubmittingId(order.id);
    try {
      const [orderRes, reviewRes] = await Promise.all([
        supabase
          .from('orders')
          .update({ customer_rating: draft.rating, customer_review: draft.comment.trim() })
          .eq('id', order.id),
        supabase.from('reviews').insert({
          user_id: user?.id,
          user_name: order.customer_name,
          cake_name: order.items?.[0]?.name || 'Custom Cake',
          rating: draft.rating,
          comment: draft.comment.trim(),
        }),
      ]);

      if (orderRes.error || reviewRes.error) {
        toast.error('Could not save your review. Please try again.');
        return;
      }

      toast.success('Thank you! Your review is now live on the Home page.');
      if (user?.id) void fetchMyOrders(user.id);
    } finally {
      setSubmittingId(null);
    }
  };

  const saveOrderInstruction = async (order: Order) => {
    const nextMsg = (instructionDraft[order.id] ?? order.cake_message ?? '').trim();
    if (!nextMsg) {
      toast.error('Please enter cake message or delivery instructions.');
      return;
    }
    setSavingInstructionId(order.id);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ cake_message: nextMsg })
        .eq('id', order.id);
      if (error) {
        toast.error('Could not save instructions.');
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, cake_message: nextMsg } : o))
      );
      toast.success('Instructions updated on order!');
    } finally {
      setSavingInstructionId(null);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <PageLoader title="Loading your profile..." />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className="max-w-md mx-auto text-center py-20 px-4 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-[#B47D22] dark:text-[#E2B35B] flex items-center justify-center mx-auto">
            <Package className="w-7 h-7" />
          </div>
          <h2 className="font-display text-2xl font-bold">Sign in to view orders</h2>
          <p className="text-sm text-[#6F6259] dark:text-stone-400">
            Log in with Google or your email to track cake status, estimated delivery days, and order history.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="btn-tactile btn-shine px-6 py-3 rounded-2xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] font-bold text-sm shadow-md"
            >
              Go to Login
            </Link>
            <Link
              href="/signup"
              className="btn-tactile px-6 py-3 rounded-2xl border border-[#E8DFD3] dark:border-[#2C2420] text-sm font-bold"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const displayName =
    profile?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split('@')[0] ||
    'Customer';

  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined);

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
        {/* Profile Header Card */}
        <div className="bg-gradient-to-br from-[#1C1613] via-[#171210] to-[#110E0D] text-[#F8F3EC] p-5 sm:p-7 rounded-3xl border border-[#2F2621] shadow-xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-full bg-[#C89236] text-[#110E0D] font-display font-extrabold text-xl flex items-center justify-center overflow-hidden ring-2 ring-[#F4D084]/70 shrink-0">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  displayName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-lg sm:text-xl font-bold truncate">
                    {displayName}
                  </h1>
                  {role !== 'user' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#C89236]/25 text-[#F4D084] text-[10px] font-extrabold uppercase">
                      {role}
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-300 truncate">
                  {user.email}
                  {profile?.phone ? ` · ${profile.phone}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {role === 'admin' && (
                <Link
                  href="/admin"
                  className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C89236] text-[#110E0D] text-xs font-bold"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Admin Studio
                </Link>
              )}
              {role === 'baker' && (
                <Link
                  href="/baker"
                  className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C89236] text-[#110E0D] text-xs font-bold"
                >
                  <ChefHat className="w-3.5 h-3.5" /> Baker Studio
                </Link>
              )}
              <button
                type="button"
                onClick={signOut}
                className="btn-tactile flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-rose-500/20 border border-white/15 text-xs font-semibold transition"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>
          </div>

          {/* Mini Summary Stats */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
              <p className="font-display text-lg sm:text-xl font-extrabold text-[#F4D084]">
                {stats.total}
              </p>
              <p className="text-[10px] text-stone-300">Total Orders</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
              <p className="font-display text-lg sm:text-xl font-extrabold text-emerald-300">
                {stats.active}
              </p>
              <p className="text-[10px] text-stone-300">In Progress</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
              <p className="font-display text-lg sm:text-xl font-extrabold text-[#F4D084]">
                ₹{stats.spent.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-stone-300">Total Spent</p>
            </div>
          </div>
        </div>

        {/* Orders Heading */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C89236]" /> My Orders
          </h2>
          <button
            type="button"
            onClick={() => user?.id && fetchMyOrders(user.id)}
            className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${fetchingOrders ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {fetchingOrders && orders.length === 0 ? (
          <div className="py-12 flex justify-center">
            <BouncingDots size="md" tone="primary" label="Fetching your orders..." />
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white dark:bg-[#191513] p-10 rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] text-center space-y-3">
            <p className="font-bold text-base">No orders placed yet</p>
            <p className="text-xs text-[#6F6259] dark:text-stone-400">
              Explore our 100% eggless custom cakes and place your first order!
            </p>
            <Link
              href="/"
              className="btn-tactile btn-shine inline-block px-5 py-2.5 rounded-full bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
            >
              Browse Cakes →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const stepIdx = STATUS_STEPS.indexOf(order.status);
              const isCancelled = order.status === 'Cancelled';

              return (
                <div
                  key={order.id}
                  className="bg-white dark:bg-[#191513] p-5 sm:p-6 rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] space-y-4 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-sm text-[#B47D22] dark:text-[#E2B35B]">
                        {order.order_code}
                      </span>
                      <p className="text-[11px] text-[#6F6259] dark:text-stone-400 mt-0.5">
                        Placed on{' '}
                        {new Date(order.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                        isCancelled
                          ? 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                          : order.status === 'Completed'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-[#8B5D14] dark:text-amber-300'
                      }`}
                    >
                      {isCancelled ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : order.status === 'Completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {order.status}
                    </span>
                  </div>

                  {!isCancelled && (
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {STATUS_STEPS.map((step, idx) => {
                        const reached = idx <= stepIdx;
                        return (
                          <div key={step} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                reached
                                  ? 'bg-gradient-to-r from-[#C89236] to-[#E2B35B]'
                                  : 'bg-[#EDE5DF] dark:bg-[#2C2420]'
                              }`}
                            />
                            <p
                              className={`text-[10px] truncate ${
                                reached
                                  ? 'font-semibold text-[#1C1613] dark:text-stone-200'
                                  : 'text-[#8C7E73] dark:text-stone-500'
                              }`}
                            >
                              {step}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="text-xs text-[#4C413A] dark:text-stone-300 bg-[#FBF8F3] dark:bg-[#231D1A] p-3.5 rounded-2xl space-y-1">
                    {(order.items || []).map((i, idx) => (
                      <p key={idx}>
                        • {i.name} ({i.weight}) × {i.qty} — ₹{i.price * i.qty}
                      </p>
                    ))}
                    {(order.delivery_address || order.delivery_date) && (
                      <p className="pt-1 text-[11px] text-[#6F6259] dark:text-stone-400">
                        {order.delivery_address ? `Delivery: ${order.delivery_address}` : ''}
                        {order.delivery_date ? ` · Date: ${order.delivery_date}` : ''}
                      </p>
                    )}
                    {order.cake_message && (
                      <p className="pt-1.5 text-[#BE2E50] dark:text-rose-400 font-semibold">
                        Instructions: &ldquo;{order.cake_message}&rdquo;
                      </p>
                    )}
                  </div>

                  {(order.status === 'Pending' || order.status === 'Baking') && (
                    <div className="pt-1 space-y-2">
                      <label className="text-[11px] font-bold text-[#6F6259] dark:text-stone-400 flex items-center gap-1.5">
                        <MessageSquarePlus className="w-3.5 h-3.5 text-[#C89236]" />
                        {order.cake_message
                          ? 'Update Instructions'
                          : 'Add Cake / Delivery Instructions'}
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="Message on cake, theme colors, or delivery note..."
                          value={instructionDraft[order.id] ?? order.cake_message ?? ''}
                          onChange={(e) =>
                            setInstructionDraft((p) => ({ ...p, [order.id]: e.target.value }))
                          }
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89236]/40"
                        />
                        <button
                          type="button"
                          disabled={savingInstructionId === order.id}
                          onClick={() => saveOrderInstruction(order)}
                          className="btn-tactile btn-shine inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
                        >
                          {savingInstructionId === order.id ? (
                            <BouncingDots size="sm" tone="gold" />
                          ) : (
                            <>
                              <Save className="w-3.5 h-3.5" /> Save
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0E7DC] dark:border-[#29221E] text-xs">
                    <span className="flex items-center gap-1.5 text-[#B47D22] dark:text-[#E2B35B] font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      {order.status === 'Completed'
                        ? 'Delivered'
                        : isCancelled
                          ? 'Order Cancelled'
                          : `Estimated Delivery: ${order.estimated_days || 2} day(s)`}
                    </span>
                    <span className="font-display font-extrabold text-sm">
                      Total: ₹{order.total_amount}
                    </span>
                  </div>

                  {order.customer_rating && (
                    <div className="pt-3 border-t border-[#F0E7DC] dark:border-[#29221E] flex items-center justify-between gap-3 text-xs">
                      <p className="text-[#6F6259] dark:text-stone-400 italic">
                        &ldquo;{order.customer_review}&rdquo;
                      </p>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {Array.from({ length: order.customer_rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-3.5 h-3.5 text-amber-400 fill-amber-400"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {!order.customer_rating && order.status === 'Completed' && (
                    <div className="pt-3 border-t border-[#F0E7DC] dark:border-[#29221E] space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <p className="text-xs font-semibold flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Rate your
                          cake
                        </p>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((n) => {
                            const current = ratingDraft[order.id]?.rating ?? 5;
                            return (
                              <button
                                key={n}
                                type="button"
                                onClick={() =>
                                  setRatingDraft((p) => ({
                                    ...p,
                                    [order.id]: {
                                      rating: n,
                                      comment: p[order.id]?.comment || '',
                                    },
                                  }))
                                }
                                aria-label={`Rate ${n} stars`}
                                className="btn-tactile p-1"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    n <= current
                                      ? 'text-amber-400 fill-amber-400'
                                      : 'text-stone-300 dark:text-stone-600'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="Share how the cake tasted & looked..."
                          value={ratingDraft[order.id]?.comment || ''}
                          onChange={(e) =>
                            setRatingDraft((p) => ({
                              ...p,
                              [order.id]: {
                                rating: p[order.id]?.rating ?? 5,
                                comment: e.target.value,
                              },
                            }))
                          }
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89236]/40"
                        />
                        <button
                          type="button"
                          disabled={submittingId === order.id}
                          onClick={() => submitReview(order)}
                          className="btn-tactile btn-shine px-4 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold flex items-center justify-center"
                        >
                          {submittingId === order.id ? (
                            <BouncingDots size="sm" tone="gold" />
                          ) : (
                            'Submit Review'
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
