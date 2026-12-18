'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/components/CartProvider';
import { Cake, Order, PromoOffer } from '@/types';
import { AppShell } from '@/components/AppShell';
import { BouncingDots, PageLoader } from '@/components/BouncingDots';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Tag,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquarePlus,
  Sparkles,
  Lock,
  Save,
} from 'lucide-react';

const FALLBACK_CAKE_IMAGE =
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&q=80';

export default function CheckoutPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const {
    cart,
    appliedOffer,
    setAppliedOffer,
    updateQty: updateCartQty,
    changeItemWeight,
    clearCart,
    cartSubtotal,
    discountAmount,
    cartTotal,
  } = useCart();

  const [cakesMap, setCakesMap] = useState<Record<string, Cake>>({});
  const [offers, setOffers] = useState<PromoOffer[]>([]);
  const [promoInput, setPromoInput] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Post-order confirmation & live instructions state
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [instructions, setInstructions] = useState('');
  const [savingInstructions, setSavingInstructions] = useState(false);
  const [instructionsSaved, setInstructionsSaved] = useState(false);

  const fetchCheckoutData = useCallback(async () => {
    const [offersRes, cakesRes] = await Promise.all([
      supabase
        .from('offers')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase.from('cakes').select('id, price, weight_options'),
    ]);
    if (offersRes.data) setOffers(offersRes.data as PromoOffer[]);
    if (cakesRes.data) {
      const map: Record<string, Cake> = {};
      for (const c of cakesRes.data as Cake[]) {
        map[c.id] = c;
      }
      setCakesMap(map);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchCheckoutData();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchCheckoutData]);

  // Pre-fill profile info once loaded
  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      setCustomerName((prev) =>
        prev ||
        profile?.full_name ||
        (user.user_metadata?.full_name as string | undefined) ||
        (user.user_metadata?.name as string | undefined) ||
        ''
      );
      setCustomerPhone((prev) => prev || profile?.phone || '');
    }, 0);
    return () => clearTimeout(t);
  }, [user, profile]);

  const applyPromoCode = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const match = offers.find((o) => o.code.toUpperCase() === code && o.is_active);
    if (!match) {
      toast.error('Invalid or expired promo code.');
      return;
    }
    setAppliedOffer(match);
    setPromoInput('');
    toast.success(`Offer ${match.code} (${match.discount_percent}% off) applied!`);
  };

  const todayIso = new Date().toISOString().split('T')[0];

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to place your order.');
      return;
    }
    if (cart.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error('Please enter your name and phone number.');
      return;
    }
    if (deliveryMode === 'delivery' && !deliveryAddress.trim()) {
      toast.error('Please enter your delivery address or switch to Pickup.');
      return;
    }

    setPlacingOrder(true);
    try {
      const orderCode = `NBL-${Math.floor(1000 + Math.random() * 9000)}`;
      const defaultEstimatedDays = 2;
      const finalAddress =
        deliveryMode === 'pickup' ? 'Self Pickup — Marripalem, Vizag' : deliveryAddress.trim();

      const { data, error } = await supabase
        .from('orders')
        .insert({
          order_code: orderCode,
          user_id: user.id,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          delivery_address: finalAddress,
          delivery_date: deliveryDate || null,
          cake_message: '',
          items: cart,
          total_amount: cartTotal,
          status: 'Pending',
          estimated_days: defaultEstimatedDays,
        })
        .select('*')
        .single();

      if (error || !data) {
        toast.error(error?.message || 'Failed to place order. Please try again.');
        return;
      }

      setPlacedOrder(data as Order);
      setInstructions('');
      setInstructionsSaved(false);
      clearCart();
      toast.success(`Order ${orderCode} confirmed! Add cake instructions below.`);
    } finally {
      setPlacingOrder(false);
    }
  };

  const savePostOrderInstructions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placedOrder) return;
    if (!instructions.trim()) {
      toast.error('Please enter cake message or delivery instructions.');
      return;
    }
    setSavingInstructions(true);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ cake_message: instructions.trim() })
        .eq('id', placedOrder.id);

      if (error) {
        toast.error('Could not save instructions. Please try again.');
        return;
      }

      setPlacedOrder((prev) =>
        prev ? { ...prev, cake_message: instructions.trim() } : prev
      );
      setInstructionsSaved(true);
      toast.success('Instructions attached to your order!');
    } finally {
      setSavingInstructions(false);
    }
  };

  if (authLoading) {
    return (
      <AppShell>
        <PageLoader title="Preparing your checkout..." />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className="max-w-md mx-auto text-center py-20 px-4 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-[#B47D22] dark:text-[#E2B35B] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold">Sign in to Checkout</h1>
          <p className="text-sm text-[#6F6259] dark:text-stone-400">
            Please log in with Google or your email to complete your cake order.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="btn-tactile btn-shine px-6 py-3 rounded-2xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
            >
              Login
            </Link>
            <Link
              href="/"
              className="btn-tactile px-6 py-3 rounded-2xl border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold"
            >
              Back to Menu
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  // POST-ORDER CONFIRMATION + ADD INSTRUCTIONS VIEW
  if (placedOrder) {
    const itemsText = (placedOrder.items || [])
      .map((i) => `- ${i.name} (${i.weight}) x${i.qty} = ₹${i.price * i.qty}`)
      .join('\n');
    const waText = encodeURIComponent(
      `Hi Nithya Bake Lab! I placed order *${placedOrder.order_code}*\n\n${itemsText}\n\n*Total:* ₹${placedOrder.total_amount}\n*Name:* ${placedOrder.customer_name}\n*Phone:* ${placedOrder.customer_phone}\n*Date:* ${placedOrder.delivery_date || 'TBD'}\n*Instructions / Message on Cake:* ${placedOrder.cake_message || instructions.trim() || 'None'}\n*Address:* ${placedOrder.delivery_address || 'Pickup'}`
    );
    const waUrl = `https://wa.me/919642188265?text=${waText}`;

    return (
      <AppShell>
        <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-page-enter">
          <div className="bg-white dark:bg-[#191513] rounded-[2rem] border border-[#E8DFD3] dark:border-[#2C2420] p-6 sm:p-10 shadow-xl space-y-6 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto animate-check-pop">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 text-[#8B5D14] dark:text-amber-300 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" /> Order Placed Successfully
              </span>
              <h1 className="font-display text-3xl font-extrabold">
                Thank you, {placedOrder.customer_name}!
              </h1>
              <p className="text-sm text-[#6F6259] dark:text-stone-400">
                Order Code:{' '}
                <strong className="font-mono text-base text-[#B47D22] dark:text-[#E2B35B]">
                  {placedOrder.order_code}
                </strong>{' '}
                · Total Payable: <strong>₹{placedOrder.total_amount}</strong>
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-semibold">
              <Clock className="w-4 h-4 text-[#C89236]" /> Estimated Delivery:{' '}
              {placedOrder.estimated_days || 2} day(s)
            </div>

            {/* Post-Order Special Instructions Box */}
            <form
              onSubmit={savePostOrderInstructions}
              className="text-left p-5 rounded-3xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#C89236]/40 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <label className="font-display font-bold text-sm flex items-center gap-2">
                  <MessageSquarePlus className="w-4 h-4 text-[#C89236]" />
                  Add Cake Message & Special Instructions
                </label>
                {instructionsSaved && (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    Saved ✓
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6F6259] dark:text-stone-400">
                Write what should appear on the cake, preferred theme colors, flavor notes, or delivery landmark instructions for this order.
              </p>
              <textarea
                rows={3}
                placeholder='e.g. Write "Happy Birthday Aarav", pastel blue & gold theme, less sweet cream, call on arrival...'
                value={instructions}
                onChange={(e) => {
                  setInstructions(e.target.value);
                  setInstructionsSaved(false);
                }}
                className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/45"
              />
              <button
                type="submit"
                disabled={savingInstructions}
                className="btn-tactile btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
              >
                {savingInstructions ? (
                  <BouncingDots size="sm" tone="gold" label="Saving..." />
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    {placedOrder.cake_message ? 'Update Instructions' : 'Save Instructions to Order'}
                  </>
                )}
              </button>
            </form>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-tactile btn-shine flex-1 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-lg"
              >
                <ExternalLink className="w-4 h-4" /> Send Order on WhatsApp
              </a>
              <Link
                href="/profile"
                className="btn-tactile flex-1 py-3.5 rounded-2xl border border-[#E8DFD3] dark:border-[#2C2420] text-xs sm:text-sm font-bold inline-flex items-center justify-center hover:bg-stone-50 dark:hover:bg-stone-900"
              >
                View in My Orders →
              </Link>
            </div>
          </div>
        </main>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="btn-tactile p-2.5 rounded-full bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420]"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Checkout</h1>
              <p className="text-xs text-[#6F6259] dark:text-stone-400">
                Review your cakes, apply promo offers & confirm delivery details
              </p>
            </div>
          </div>
        </div>

        {cart.length === 0 ? (
          <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-12 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-[#C89236]/30 flex items-center justify-center">
              <ShoppingCart className="w-8 h-8 text-[#C89236]" strokeWidth={2} />
            </div>
            <h2 className="font-display text-xl font-bold">Your cart is empty</h2>
            <p className="text-xs text-[#6F6259] dark:text-stone-400">
              Browse our 100% eggless custom cakes and add your favorites to checkout.
            </p>
            <Link
              href="/"
              className="btn-tactile btn-shine inline-block px-6 py-3 rounded-2xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
            >
              Browse Menu →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Cart Items + Delivery Form */}
            <div className="lg:col-span-7 min-w-0 space-y-6">
              {/* Cart Items */}
              <section className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 sm:p-6 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-lg flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4 text-[#C89236]" strokeWidth={2.2} /> Your Cakes ({cart.length})
                  </h2>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        clearCart();
                        toast.success('Cart discarded');
                      }}
                      className="btn-tactile inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Discard Cart
                    </button>
                    <Link
                      href="/"
                      className="text-xs font-bold text-[#B47D22] dark:text-[#E2B35B] hover:underline"
                    >
                      + Add more
                    </Link>
                  </div>
                </div>

                <div className="space-y-3">
                  {cart.map((item) => {
                    const cakeMeta = cakesMap[item.id];
                    const availableWeights = cakeMeta?.weight_options?.length
                      ? cakeMeta.weight_options
                      : [{ label: item.weight, multiplier: 1, price: item.price }];

                    return (
                      <div
                        key={`${item.id}-${item.weight}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#2C2420]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image_url || FALLBACK_CAKE_IMAGE}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_CAKE_IMAGE;
                            }}
                            className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#EDE4D8]"
                          />
                          <div className="min-w-0 space-y-1">
                            <p className="font-bold text-sm truncate">{item.name}</p>
                            <div className="flex flex-wrap items-center gap-2">
                              {availableWeights.length > 1 ? (
                                <select
                                  aria-label={`Change weight for ${item.name}`}
                                  value={item.weight}
                                  onChange={(e) => {
                                    const nextLabel = e.target.value;
                                    const opt = availableWeights.find((w) => w.label === nextLabel);
                                    if (!opt) return;
                                    const nextPrice =
                                      opt.price ??
                                      Math.round((cakeMeta?.price || item.price) * opt.multiplier);
                                    changeItemWeight(item.id, item.weight, nextLabel, nextPrice);
                                    toast.success(`Updated ${item.name} to ${nextLabel}`);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-white dark:bg-[#191513] border border-[#C89236]/50 text-[11px] font-bold text-[#8B5D14] dark:text-amber-300"
                                >
                                  {availableWeights.map((opt) => {
                                    const p =
                                      opt.price ??
                                      Math.round((cakeMeta?.price || item.price) * opt.multiplier);
                                    return (
                                      <option key={opt.label} value={opt.label}>
                                        {opt.label} · ₹{p}
                                      </option>
                                    );
                                  })}
                                </select>
                              ) : (
                                <span className="text-xs text-[#6F6259] dark:text-stone-400">
                                  {item.weight} · ₹{item.price} each
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <span className="font-display font-bold text-sm">
                            ₹{item.price * item.qty}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, item.weight, -1)}
                              className="btn-tactile p-1.5 rounded-lg bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#342B26]"
                              aria-label="Decrease quantity"
                            >
                              {item.qty === 1 ? (
                                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                              ) : (
                                <Minus className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <span className="font-bold text-sm w-5 text-center">{item.qty}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, item.weight, 1)}
                              className="btn-tactile p-1.5 rounded-lg bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D]"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Delivery & Contact Form */}
              <form
                id="checkout-form"
                onSubmit={placeOrder}
                className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 sm:p-6 space-y-4 shadow-sm"
              >
                <h2 className="font-display font-bold text-lg">Contact & Delivery Details</h2>

                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#2C2420]">
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('delivery')}
                    className={`btn-tactile py-2.5 rounded-xl text-xs font-bold ${
                      deliveryMode === 'delivery'
                        ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D]'
                        : 'text-[#6F6259] dark:text-stone-400'
                    }`}
                  >
                    Home Delivery (Vizag)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('pickup')}
                    className={`btn-tactile py-2.5 rounded-xl text-xs font-bold ${
                      deliveryMode === 'pickup'
                        ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D]'
                        : 'text-[#6F6259] dark:text-stone-400'
                    }`}
                  >
                    Self Pickup (Marripalem)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#6F6259] dark:text-stone-400">
                      Full Name *
                    </label>
                    <input
                      required
                      type="text"
                      placeholder="Your full name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#6F6259] dark:text-stone-400">
                      Phone / WhatsApp *
                    </label>
                    <input
                      required
                      type="tel"
                      placeholder="10-digit mobile number"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/40"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#6F6259] dark:text-stone-400">
                    Preferred Celebration / Delivery Date
                  </label>
                  <input
                    type="date"
                    min={todayIso}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/40"
                  />
                </div>

                {deliveryMode === 'delivery' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#6F6259] dark:text-stone-400">
                      Delivery Address in Visakhapatnam *
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Door no., street, landmark in Vizag..."
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/40"
                    />
                  </div>
                )}

                <p className="text-[11px] text-[#B47D22] dark:text-[#E2B35B] font-semibold pt-1">
                  Note: You can add your custom cake message & special instructions right after placing the order!
                </p>
              </form>
            </div>

            {/* RIGHT: Promo Code & Sticky Order Summary */}
            <div className="lg:col-span-5 min-w-0 space-y-5 lg:sticky lg:top-24">
              {/* Promo Code Box */}
              <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 space-y-3 shadow-sm">
                <h3 className="font-display font-bold text-base flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#BE2E50]" /> Apply Promo Offer
                </h3>

                {appliedOffer ? (
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800/60 text-xs">
                    <div>
                      <p className="font-bold text-emerald-800 dark:text-emerald-300">
                        {appliedOffer.code} ({appliedOffer.discount_percent}% OFF)
                      </p>
                      {cartSubtotal < appliedOffer.min_order && (
                        <p className="text-[10px] text-[#6F6259] dark:text-stone-400">
                          Add ₹{appliedOffer.min_order - cartSubtotal} more to unlock discount
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setAppliedOffer(null)}
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={applyPromoCode} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter promo code..."
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#342B26] text-xs font-mono uppercase"
                    />
                    <button
                      type="submit"
                      className="btn-tactile px-4 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
                    >
                      Apply
                    </button>
                  </form>
                )}

                {offers.length > 0 && !appliedOffer && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {offers.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          setAppliedOffer(o);
                          toast.success(`Applied ${o.code}!`);
                        }}
                        className="btn-tactile px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-[#C89236]/40 text-[10px] font-bold text-[#8B5D14] dark:text-amber-300"
                      >
                        {o.code} · {o.discount_percent}% OFF
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Order Summary */}
              <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-6 space-y-4 shadow-md">
                <h3 className="font-display font-bold text-lg">Bill Summary</h3>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-[#6F6259] dark:text-stone-400">
                    <span>Item Subtotal</span>
                    <span className="font-semibold text-[#1C1613] dark:text-stone-200">
                      ₹{cartSubtotal}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between font-bold text-emerald-600 dark:text-emerald-400">
                      <span>Promo Savings ({appliedOffer?.code})</span>
                      <span>-₹{discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#6F6259] dark:text-stone-400">
                    <span>Mode</span>
                    <span className="font-semibold capitalize">{deliveryMode}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F0E7DC] dark:border-[#29221E] flex items-center justify-between">
                  <span className="font-bold text-base">Total Payable</span>
                  <span className="font-display text-2xl font-extrabold text-[#B47D22] dark:text-[#E2B35B]">
                    ₹{cartTotal}
                  </span>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={placingOrder}
                  className="btn-tactile btn-shine w-full py-4 rounded-2xl bg-gradient-to-r from-[#1C1613] to-[#2F2520] dark:from-[#C89236] dark:to-[#E2B35B] text-[#F4D084] dark:text-[#110E0D] font-extrabold text-sm flex items-center justify-center shadow-xl disabled:opacity-70"
                >
                  {placingOrder ? (
                    <BouncingDots size="sm" tone="gold" label="Confirming Order..." />
                  ) : (
                    'Place Order →'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}
