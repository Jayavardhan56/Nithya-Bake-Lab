'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/components/CartProvider';
import { Cake, PromoOffer, Review, StoreStats } from '@/types';
import { AppShell } from '@/components/AppShell';
import { BouncingDots } from '@/components/BouncingDots';
import { BrandLogo } from '@/components/BrandLogo';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Search,
  Star,
  MapPin,
  Phone,
  Camera,
  PlayCircle,
  ShoppingCart,
  X,
  Plus,
  Minus,
  CheckCircle2,
  Award,
  SlidersHorizontal,
  Sparkles,
  Lock,
  Heart,
  Gift,
  PartyPopper,
  ArrowRight,
  Tag,
  Copy,
  Check,
  Eye,
  ShieldCheck,
  MessageSquare,
  Trash2,
  ChevronDown,
} from 'lucide-react';

const FALLBACK_CAKE_IMAGE =
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&q=80';

const SERVICES = [
  {
    title: 'Engagement & Weddings',
    desc: 'Multi-tier floral & custom eggless celebration cakes crafted to match your palette.',
    icon: Heart,
  },
  {
    title: 'Kids & Cartoon Themes',
    desc: 'Boss Baby, Astronaut, Karate, and handcrafted fondant toppers kids adore.',
    icon: PartyPopper,
  },
  {
    title: 'Birthdays & Anniversaries',
    desc: "Men's classic cakes, velvety heart cakes, and personalized message creations.",
    icon: Gift,
  },
];

type SortOption = 'recommended' | 'price_asc' | 'price_desc' | 'rating';

export default function HomePage() {
  const { user, role } = useAuth();
  const {
    cart,
    appliedOffer,
    setAppliedOffer,
    addItem,
    updateQty,
    clearCart,
    cartCount,
    cartSubtotal,
    discountAmount,
    cartTotal,
  } = useCart();
  const [cakes, setCakes] = useState<Cake[]>([]);
  const [offers, setOffers] = useState<PromoOffer[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<StoreStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [onlyBestsellers, setOnlyBestsellers] = useState(false);
  const [minRating, setMinRating] = useState<number>(0);

  // Selected weight per cake card
  const [selectedWeights, setSelectedWeights] = useState<Record<string, number>>({});
  const [quickViewCake, setQuickViewCake] = useState<Cake | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [cartBumpKey, setCartBumpKey] = useState(0);
  const [copiedOfferId, setCopiedOfferId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [cakesRes, statsRes, reviewsRes, offersRes] = await Promise.all([
        supabase.from('cakes').select('*').order('created_at', { ascending: false }),
        supabase.from('store_stats').select('*').eq('id', 1).maybeSingle(),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }).limit(100),
        supabase
          .from('offers')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
      ]);

      setCakes((cakesRes.data as Cake[]) || []);
      setStats((statsRes.data as StoreStats) || null);
      setReviews((reviewsRes.data as Review[]) || []);
      setOffers((offersRes.data as PromoOffer[]) || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchData]);

  useEffect(() => {
    if (!quickViewCake) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickViewCake(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickViewCake]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(cakes.map((c) => c.category).filter(Boolean)));
    return ['All', ...unique];
  }, [cakes]);

  const filteredCakes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cakes
      .filter((cake) => {
        const matchesSearch =
          !q ||
          cake.name.toLowerCase().includes(q) ||
          (cake.description || '').toLowerCase().includes(q) ||
          cake.category.toLowerCase().includes(q);
        const matchesCategory = selectedCategory === 'All' || cake.category === selectedCategory;
        const matchesBestseller = !onlyBestsellers || cake.is_bestseller;
        const matchesRating = cake.rating >= minRating;
        return matchesSearch && matchesCategory && matchesBestseller && matchesRating;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        return Number(b.is_bestseller) - Number(a.is_bestseller);
      });
  }, [cakes, searchQuery, selectedCategory, sortBy, onlyBestsellers, minRating]);

  const averageRating = useMemo(() => {
    if (reviews.length > 0) {
      const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
      return avg.toFixed(1);
    }
    if (cakes.length > 0) {
      const avg = cakes.reduce((s, c) => s + c.rating, 0) / cakes.length;
      return avg.toFixed(1);
    }
    return null;
  }, [reviews, cakes]);

  const signatureHighlight = useMemo(() => {
    if (cakes.length === 0) return null;
    return cakes.find((c) => c.is_bestseller && c.is_available) || cakes[0];
  }, [cakes]);

  const getReviewsForCake = useCallback(
    (cakeName: string) => {
      const target = cakeName.trim().toLowerCase();
      return reviews.filter((r) => (r.cake_name || '').trim().toLowerCase() === target);
    },
    [reviews]
  );

  const getCakePrice = (cake: Cake) => {
    const idx = selectedWeights[cake.id] ?? 0;
    const opt = cake.weight_options?.[idx] || { label: '0.5 kg', multiplier: 1 };
    return {
      label: opt.label,
      price: opt.price ?? Math.round(cake.price * opt.multiplier),
    };
  };

  const addToCart = (cake: Cake) => {
    if (!user) {
      toast.error('Please login to view prices and add items to cart.');
      return;
    }
    const { label, price } = getCakePrice(cake);
    addItem({
      id: cake.id,
      name: cake.name,
      weight: label,
      price,
      image_url: cake.image_url,
    });
    setJustAddedId(cake.id);
    setCartBumpKey((k) => k + 1);
    setTimeout(() => setJustAddedId((curr) => (curr === cake.id ? null : curr)), 950);
    toast.success(`Added ${cake.name} (${label})`);
  };

  const updateCartQty = (id: string, weight: string, delta: number) => {
    updateQty(id, weight, delta);
    if (delta > 0) setCartBumpKey((k) => k + 1);
  };

  const handleApplyOffer = (offer: PromoOffer) => {
    setAppliedOffer(offer);
    setCopiedOfferId(offer.id);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(offer.code).catch(() => {});
    }
    toast.success(`Offer ${offer.code} applied (${offer.discount_percent}% off)!`);
    setTimeout(() => setCopiedOfferId(null), 1800);
  };

  return (
    <AppShell>
      <main className="animate-main-reveal max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 space-y-10">
        {/* HERO SECTION */}
        {!user ? (
          <section className="rounded-[2rem] bg-gradient-to-br from-[#1C1613] via-[#15110F] to-[#0D0A09] text-[#F8F3EC] p-6 sm:p-10 shadow-2xl shadow-stone-950/20 border border-[#2F2621] relative overflow-hidden">
            <div className="animate-aurora absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#C89236]/20 blur-3xl pointer-events-none" />
            <div className="animate-aurora-reverse absolute -left-20 -bottom-24 w-72 h-72 rounded-full bg-[#BE2E50]/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5 animate-slide-left">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#C89236]/20 border border-[#C89236]/40 text-[#F4D084] text-[11px] font-bold flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" /> FSSAI Registered Home Baker
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">
                    100% Eggless Homemade
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/10 text-stone-200 text-[11px] font-medium flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#E2B35B]" /> Marripalem, Vizag
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E2B35B]">
                    Nithya Bake Lab
                  </p>
                  <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight leading-[1.08]">
                    Handcrafted Cakes,{' '}
                    <span className="text-[#F4D084]">Baked Fresh Daily</span>
                  </h1>
                </div>

                <p className="text-stone-300 text-sm sm:text-base max-w-xl leading-relaxed">
                  Artisanal custom theme & celebration cakes crafted with pure ingredients by{' '}
                  <strong className="text-white">Aruna</strong> in Marripalem, Visakhapatnam – 530018.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href="#menu-grid"
                    className="btn-tactile btn-shine inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#C89236] to-[#E2B35B] text-[#110E0D] font-extrabold text-xs sm:text-sm shadow-lg"
                  >
                    Explore Menu <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="tel:+919642188265"
                    className="btn-tactile inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#E2B35B]" /> 9642188265
                  </a>
                  <a
                    href="https://instagram.com/nithyabakelab_vizag"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-semibold"
                  >
                    <Camera className="w-3.5 h-3.5 text-rose-300" /> Instagram
                  </a>
                  <a
                    href="https://www.youtube.com/@i_am__arunamurali"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-semibold"
                  >
                    <PlayCircle className="w-3.5 h-3.5 text-red-400" /> YouTube
                  </a>
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-2 lg:hidden">
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
                    <p className="font-display text-xl font-extrabold text-[#F4D084]">
                      {stats ? `${stats.completed_cakes_count}+` : '—'}
                    </p>
                    <p className="text-[10px] text-stone-300">Cakes Baked</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
                    <p className="font-display text-xl font-extrabold text-[#F4D084]">
                      {stats ? stats.active_since : '—'}
                    </p>
                    <p className="text-[10px] text-stone-300">Baking Since</p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
                    <p className="font-display text-xl font-extrabold text-emerald-300">
                      {averageRating ? `${averageRating}★` : '100%'}
                    </p>
                    <p className="text-[10px] text-stone-300">
                      {averageRating ? 'Avg Rating' : 'Eggless'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="hidden lg:flex lg:col-span-5 flex-col gap-3.5 animate-slide-right">
                <div className="bg-white/5 backdrop-blur-md border border-[#C89236]/30 rounded-3xl p-4 space-y-3.5 animate-float-slow">
                  {signatureHighlight ? (
                    <div
                      onClick={() => setQuickViewCake(signatureHighlight)}
                      className="relative h-48 rounded-2xl overflow-hidden cursor-pointer group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signatureHighlight.image_url || FALLBACK_CAKE_IMAGE}
                        alt={signatureHighlight.name}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_CAKE_IMAGE;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <BrandLogo size={50} variant="seal" className="shadow-md" />
                        <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur text-[10px] font-bold text-[#F4D084]">
                          {signatureHighlight.is_bestseller ? 'Live Bestseller' : 'Featured Cake'}
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#E2B35B]">
                            {signatureHighlight.category}
                          </p>
                          <p className="font-display font-bold text-base text-white">
                            {signatureHighlight.name}
                          </p>
                        </div>
                        <span className="px-2 py-1 rounded-xl bg-black/70 text-xs font-bold flex items-center gap-1">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {signatureHighlight.rating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="h-48 rounded-2xl bg-[#14110F] border border-[#C89236]/25 flex flex-col items-center justify-center gap-3 p-4 text-center">
                      <BrandLogo size={124} variant="seal" className="shadow-xl animate-pulse-gold" />
                      <p className="text-xs text-[#F4D084] font-semibold">
                        100% Eggless Homemade Bakery · Marripalem, Vizag
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-white/5 rounded-2xl p-3 text-center border border-white/10">
                      <p className="font-display text-2xl font-extrabold text-[#F4D084]">
                        {stats ? `${stats.completed_cakes_count}+` : '—'}
                      </p>
                      <p className="text-[10px] text-stone-300">Cakes Baked</p>
                    </div>
                    <div className="bg-white/5 rounded-2xl p-3 text-center border border-white/10">
                      <p className="font-display text-2xl font-extrabold text-[#F4D084]">
                        {stats ? stats.active_since : '—'}
                      </p>
                      <p className="text-[10px] text-stone-300">Since</p>
                    </div>
                    <div className="bg-white/5 rounded-2xl p-3 text-center border border-white/10">
                      <p className="font-display text-2xl font-extrabold text-emerald-300">
                        {averageRating ? `${averageRating}★` : '100%'}
                      </p>
                      <p className="text-[10px] text-stone-300">
                        {averageRating ? 'Live Rating' : 'Eggless'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-gradient-to-r from-[#1C1613] via-[#181311] to-[#110E0D] text-[#F8F3EC] p-5 sm:p-6 border border-[#2F2621] flex flex-wrap items-center justify-between gap-4 shadow-lg relative overflow-hidden">
            <div className="animate-aurora absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#C89236]/15 blur-2xl pointer-events-none" />
            <div className="relative z-10 flex items-center gap-3.5">
              <BrandLogo size={50} variant="seal" className="shadow-md" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#E2B35B]">
                  Nithya Bake Lab · Slice of Heaven
                </p>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold">
                  Fresh Eggless Offers & Menu
                </h1>
              </div>
            </div>
            <div className="relative z-10 flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-full bg-white/10 text-stone-200 font-semibold">
                {stats ? `${stats.completed_cakes_count}+ Cakes Baked` : '100% Eggless'}
              </span>
              {averageRating && (
                <span className="px-3 py-1.5 rounded-full bg-amber-500/20 text-[#F4D084] font-bold flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-[#E2B35B] text-[#E2B35B]" /> {averageRating} Rated
                </span>
              )}
              {cartCount > 0 && (
                <Link
                  href="/checkout"
                  className="btn-tactile btn-shine px-3.5 py-1.5 rounded-full bg-[#C89236] text-[#110E0D] font-extrabold inline-flex items-center gap-1.5"
                >
                  <ShoppingCart className="w-3.5 h-3.5" strokeWidth={2.2} /> Checkout ({cartCount})
                </Link>
              )}
            </div>
          </section>
        )}

        {/* Login Prompt Banner (if logged out) */}
        {!user && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] shadow-sm">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-[#B47D22] dark:text-[#E2B35B] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm text-[#4C413A] dark:text-stone-300 leading-snug">
                <strong className="font-bold text-[#1C1613] dark:text-white">
                  Sign in with Google
                </strong>{' '}
                to unlock cake prices, apply promo offers, and place orders.
              </span>
            </div>
            <div className="flex gap-2.5 shrink-0 w-full sm:w-auto">
              <Link
                href="/login"
                className="btn-tactile btn-shine flex-1 sm:flex-none text-center px-5 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold shadow-sm"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="btn-tactile flex-1 sm:flex-none text-center px-5 py-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold hover:border-[#C89236]"
              >
                Sign Up
              </Link>
            </div>
          </div>
        )}

        {/* LIVE OFFERS SECTION */}
        <section id="offers" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#B47D22] dark:text-[#E2B35B]">
                Sweet Savings
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Festive Offers & Promo Codes
              </h2>
            </div>
            {appliedOffer && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Active: {appliedOffer.code} (
                {appliedOffer.discount_percent}% OFF)
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-40 rounded-3xl bg-[#EDE4D8] dark:bg-[#211B18] animate-pulse"
                />
              ))}
            </div>
          ) : offers.length === 0 ? (
            <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-[#B47D22] dark:text-[#E2B35B] flex items-center justify-center shrink-0">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display font-bold text-base">
                    No active promo codes right now
                  </p>
                  <p className="text-xs text-[#6F6259] dark:text-stone-400">
                    Seasonal and festive discounts added by Nithya Bake Lab will appear here live.
                  </p>
                </div>
              </div>
              {role === 'admin' && (
                <Link
                  href="/admin/offers"
                  className="btn-tactile px-4 py-2 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold shrink-0"
                >
                  Manage Offers in Admin →
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {offers.map((offer, idx) => {
                const isApplied = appliedOffer?.id === offer.id;
                const isCopied = copiedOfferId === offer.id;

                return (
                  <div
                    key={offer.id}
                    style={{ animationDelay: `${idx * 70}ms` }}
                    className="animate-card-rise rounded-3xl border border-[#C89236]/40 bg-gradient-to-br from-[#FFF9EE] to-white dark:from-[#211B13] dark:to-[#191513] p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-[#1C1613] dark:bg-white/10 text-[#F4D084] text-[10px] font-extrabold tracking-wider">
                          {offer.badge || 'SPECIAL OFFER'}
                        </span>
                        <span className="text-xs font-extrabold text-[#BE2E50] dark:text-rose-400">
                          {offer.discount_percent}% OFF
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base sm:text-lg leading-snug">
                        {offer.title}
                      </h3>
                      <p className="text-xs text-[#6F6259] dark:text-stone-400 leading-relaxed">
                        {offer.subtitle ||
                          (offer.min_order > 0
                            ? `Valid on orders above ₹${offer.min_order}.`
                            : 'Valid on all eggless cakes.')}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-black/5 dark:border-white/10">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/10">
                        <Tag className="w-3 h-3 text-[#C89236]" /> {offer.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApplyOffer(offer)}
                        className={`btn-tactile btn-shine inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${
                          isApplied
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D]'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Applied
                          </>
                        ) : isApplied ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Active
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Apply Code
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* SEARCH + FILTER BAR */}
        <section id="menu-grid" className="space-y-4 pt-2">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#B47D22] dark:text-[#E2B35B]">
                Freshly Baked Menu
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Choose Your Celebration Cake
              </h2>
            </div>
            <p className="text-xs text-[#6F6259] dark:text-stone-400">
              Showing {filteredCakes.length} eggless creations
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8C7E73] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search engagement cakes, boss baby, chocolate truffle..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-3 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/40 shadow-sm transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#8C7E73] hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Mobile Clean Dropdowns + Filter Chips */}
            <div className="md:hidden grid grid-cols-2 gap-2 w-full">
              <div className="relative">
                <label htmlFor="home-category-select" className="sr-only">
                  Select Cake Category
                </label>
                <select
                  id="home-category-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-8 py-3 rounded-2xl bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] text-xs font-bold shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/40"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#F4D084] dark:text-[#110E0D] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>

              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort cakes"
                  className="w-full appearance-none pl-3.5 pr-8 py-3 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-semibold text-[#4C413A] dark:text-stone-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/40"
                >
                  <option value="recommended">Sort: Recommended</option>
                  <option value="rating">Rated: High to Low</option>
                  <option value="price_asc">Cost: Low to High</option>
                  <option value="price_desc">Cost: High to Low</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#8C7E73] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>

              <button
                type="button"
                onClick={() => setOnlyBestsellers(!onlyBestsellers)}
                className={`btn-tactile px-3 py-2.5 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 shadow-sm ${
                  onlyBestsellers
                    ? 'bg-[#1C1613] text-[#F4D084] border-[#1C1613] dark:bg-[#C89236] dark:text-[#110E0D] dark:border-[#C89236]'
                    : 'bg-white dark:bg-[#191513] border-[#E8DFD3] dark:border-[#2C2420] text-[#4C413A] dark:text-stone-300'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" /> Bestsellers
              </button>

              <button
                type="button"
                onClick={() => setMinRating(minRating === 4.8 ? 0 : 4.8)}
                className={`btn-tactile px-3 py-2.5 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 shadow-sm ${
                  minRating === 4.8
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-[#191513] border-[#E8DFD3] dark:border-[#2C2420] text-[#4C413A] dark:text-stone-300'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" /> Rating 4.8+
              </button>
            </div>

            {/* Desktop Controls */}
            <div className="hidden md:flex items-center gap-2 flex-wrap">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort cakes"
                className="px-3.5 py-3 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-semibold text-[#4C413A] dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-[#C89236]/40 shadow-sm"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="rating">Rated: High to Low</option>
                <option value="price_asc">Cost: Low to High</option>
                <option value="price_desc">Cost: High to Low</option>
              </select>

              <button
                type="button"
                onClick={() => setOnlyBestsellers(!onlyBestsellers)}
                className={`btn-tactile shrink-0 px-3.5 py-3 rounded-2xl text-xs font-bold border whitespace-nowrap flex items-center gap-1.5 shadow-sm ${
                  onlyBestsellers
                    ? 'bg-[#1C1613] text-[#F4D084] border-[#1C1613] dark:bg-[#C89236] dark:text-[#110E0D] dark:border-[#C89236]'
                    : 'bg-white dark:bg-[#191513] border-[#E8DFD3] dark:border-[#2C2420] text-[#4C413A] dark:text-stone-300'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Bestsellers
              </button>

              <button
                type="button"
                onClick={() => setMinRating(minRating === 4.8 ? 0 : 4.8)}
                className={`btn-tactile shrink-0 px-3.5 py-3 rounded-2xl text-xs font-bold border whitespace-nowrap flex items-center gap-1.5 shadow-sm ${
                  minRating === 4.8
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-[#191513] border-[#E8DFD3] dark:border-[#2C2420] text-[#4C413A] dark:text-stone-300'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> Rating 4.8+
              </button>
            </div>
          </div>

          <div className="hidden md:flex flex-wrap items-center gap-2 w-full">
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`btn-tactile shrink-0 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] shadow-sm'
                    : 'bg-white dark:bg-[#191513] text-[#6F6259] dark:text-stone-400 border border-[#E8DFD3] dark:border-[#2C2420] hover:border-[#C89236]/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* CAKE MENU GRID */}
        <section>
          {loading ? (
            <div className="space-y-6">
              <div className="flex justify-center py-4">
                <BouncingDots size="md" tone="primary" label="Loading freshly baked menu..." />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="h-80 rounded-3xl bg-[#EDE4D8] dark:bg-[#211B18] animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : cakes.length === 0 ? (
            <div className="text-center py-16 px-4 bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] space-y-3">
              <p className="font-display text-xl font-bold">Menu is being updated</p>
              <p className="text-xs text-[#6F6259] dark:text-stone-400 max-w-md mx-auto">
                No cakes are currently published from the database.
              </p>
              {(role === 'admin' || role === 'baker') && (
                <Link
                  href={role === 'admin' ? '/admin/menu' : '/baker'}
                  className="btn-tactile btn-shine inline-block mt-2 px-5 py-2.5 rounded-full bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
                >
                  Open Studio to Add Cakes →
                </Link>
              )}
            </div>
          ) : filteredCakes.length === 0 ? (
            <div className="text-center py-16 px-4 bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] space-y-3">
              <p className="font-display text-xl font-bold">No cakes match your filters</p>
              <p className="text-xs text-[#6F6259] dark:text-stone-400">
                Try clearing your search or choosing another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setOnlyBestsellers(false);
                  setMinRating(0);
                }}
                className="btn-tactile btn-shine mt-2 px-5 py-2.5 rounded-full bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCakes.map((cake, idx) => {
                const { label: activeWeight, price: activePrice } = getCakePrice(cake);
                const cartItem = cart.find(
                  (i) => i.id === cake.id && i.weight === activeWeight
                );
                const itemRevs = getReviewsForCake(cake.name);
                const liveAvg =
                  itemRevs.length > 0
                    ? (itemRevs.reduce((s, r) => s + r.rating, 0) / itemRevs.length).toFixed(1)
                    : cake.rating.toFixed(1);
                const liveCnt = itemRevs.length > 0 ? itemRevs.length : cake.reviews_count;
                const isJustAdded = justAddedId === cake.id;

                return (
                  <article
                    key={cake.id}
                    style={{ animationDelay: `${Math.min(idx, 6) * 65}ms` }}
                    className="animate-card-rise group bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-amber-950/10 hover:border-[#C89236]/50 hover:-translate-y-1.5 transition-all duration-300 flex flex-col"
                  >
                    <div
                      onClick={() => setQuickViewCake(cake)}
                      className="card-sheen relative h-56 overflow-hidden bg-[#F2EAE0] dark:bg-[#221C19] cursor-pointer"
                    >
                      {isJustAdded && (
                        <span className="animate-pop-badge absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold shadow-xl pointer-events-none">
                          +1 Added!
                        </span>
                      )}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cake.image_url || FALLBACK_CAKE_IMAGE}
                        alt={cake.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_CAKE_IMAGE;
                        }}
                        className="w-full h-full object-cover group-hover:scale-110 transition duration-700 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      {!cake.is_available && (
                        <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center">
                          <span className="px-3.5 py-1.5 rounded-full bg-black/80 text-white text-xs font-bold">
                            Currently Unavailable
                          </span>
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        {cake.is_bestseller && (
                          <span className="animate-shimmer-gold px-2.5 py-1 rounded-full text-[#110E0D] text-[10px] font-extrabold shadow-sm">
                            Bestseller
                          </span>
                        )}
                        <span className="px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[10px] font-bold shadow-sm flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-[2px] border border-white flex items-center justify-center bg-white">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          </span>
                          Eggless
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setQuickViewCake(cake);
                        }}
                        aria-label={`Quick view ${cake.name}`}
                        className="btn-tactile absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-black/65 backdrop-blur-md text-white border border-white/15 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setQuickViewCake(cake);
                        }}
                        className="btn-tactile absolute bottom-3 right-3 z-10 px-2.5 py-1 rounded-xl bg-black/75 hover:bg-black/90 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1"
                        title="Read reviews for this cake"
                      >
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {liveAvg}
                        <span className="text-stone-300 text-[10px]">({liveCnt})</span>
                      </button>
                    </div>

                    <div className="p-5 flex flex-col flex-1 justify-between gap-3.5">
                      <div>
                        <p className="text-[11px] font-bold text-[#B47D22] dark:text-[#E2B35B] uppercase tracking-wider">
                          {cake.category}
                        </p>
                        <h3 className="font-display font-bold text-lg mt-0.5 leading-snug text-[#1C1613] dark:text-[#F8F3EC]">
                          {cake.name}
                        </h3>
                        <p className="text-xs text-[#6F6259] dark:text-stone-400 mt-1 line-clamp-2 leading-relaxed">
                          {cake.description}
                        </p>
                        <button
                          type="button"
                          onClick={() => setQuickViewCake(cake)}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#B47D22] dark:text-[#E2B35B] hover:underline"
                        >
                          <MessageSquare className="w-3 h-3" />
                          Read reviews ({liveCnt})
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(cake.weight_options || []).map((opt, wIdx) => {
                          const tierPrice = opt.price ?? Math.round(cake.price * opt.multiplier);
                          const inCartThisWeight = cart.some(
                            (c) => c.id === cake.id && c.weight === opt.label
                          );
                          return (
                            <button
                              type="button"
                              key={opt.label}
                              onClick={() =>
                                setSelectedWeights((prev) => ({ ...prev, [cake.id]: wIdx }))
                              }
                              className={`btn-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                                (selectedWeights[cake.id] ?? 0) === wIdx
                                  ? 'border-[#C89236] bg-amber-50 text-[#8B5D14] dark:bg-amber-950/50 dark:border-amber-500/60 dark:text-amber-300 shadow-xs'
                                  : 'border-[#E8DFD3] dark:border-[#2C2420] text-[#6F6259] dark:text-stone-400 hover:border-[#C89236]/50'
                              }`}
                            >
                              {inCartThisWeight && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                                  title="In cart"
                                />
                              )}
                              {opt.label}
                              {user ? ` · ₹${tierPrice}` : ''}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[#F0E7DC] dark:border-[#29221E]">
                        {user ? (
                          <div>
                            <p className="font-display text-xl font-extrabold text-[#1C1613] dark:text-white">
                              ₹{activePrice}
                            </p>
                            <p className="text-[10px] font-semibold text-[#6F6259] dark:text-stone-400">
                              {activeWeight}
                            </p>
                          </div>
                        ) : (
                          <Link
                            href="/login"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#BE2E50] dark:text-rose-400 hover:underline"
                          >
                            <Lock className="w-3.5 h-3.5" /> Login for price
                          </Link>
                        )}

                        {user ? (
                          cartItem ? (
                            <div
                              key={`${cake.id}-${cartItem.qty}`}
                              className="animate-cart-bump flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 border border-[#C89236]/40 rounded-xl p-1"
                            >
                              <button
                                type="button"
                                onClick={() => updateCartQty(cake.id, activeWeight, -1)}
                                aria-label="Decrease quantity"
                                className="btn-tactile p-1.5 rounded-lg bg-white dark:bg-[#191513] text-[#1C1613] dark:text-amber-300 shadow-sm"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-bold text-xs w-5 text-center">
                                {cartItem.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(cake.id, activeWeight, 1)}
                                aria-label="Increase quantity"
                                className="btn-tactile p-1.5 rounded-lg bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] shadow-sm"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!cake.is_available}
                              onClick={() => addToCart(cake)}
                              className={`btn-tactile btn-shine px-4 py-2.5 rounded-xl text-xs font-bold ${
                                isJustAdded
                                  ? 'bg-emerald-600 text-white animate-cart-bump'
                                  : cake.is_available
                                    ? 'bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] shadow-sm'
                                    : 'bg-stone-200 dark:bg-stone-800 text-stone-500 cursor-not-allowed'
                              }`}
                            >
                              {isJustAdded
                                ? 'Added ✓'
                                : cake.is_available
                                  ? 'ADD +'
                                  : 'Unavailable'}
                            </button>
                          )
                        ) : (
                          <Link
                            href="/login"
                            className="btn-tactile px-4 py-2 rounded-xl bg-[#EFE7DA] dark:bg-[#241E1B] text-xs font-bold text-[#1C1613] dark:text-stone-200 hover:bg-[#1C1613] hover:text-[#F4D084]"
                          >
                            Unlock
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* OCCASIONS & SERVICES SECTION */}
        <section id="services" className="space-y-4 pt-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#B47D22] dark:text-[#E2B35B]">
              Bespoke Celebrations
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">Occasions We Bake For</h2>
            <p className="text-xs text-[#6F6259] dark:text-stone-400 mt-0.5">
              Custom 100% eggless creations tailored for every milestone in Visakhapatnam
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SERVICES.map((svc, idx) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.title}
                  style={{ animationDelay: `${idx * 80}ms` }}
                  className="animate-card-rise bg-white dark:bg-[#191513] p-6 rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] space-y-3 hover:border-[#C89236]/60 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#1C1613] dark:bg-[#C89236]/20 text-[#F4D084] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base sm:text-lg">{svc.title}</h3>
                  <p className="text-xs text-[#6F6259] dark:text-stone-400 leading-relaxed">
                    {svc.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* TRUSTED REVIEWS SECTION */}
        <section className="space-y-4 pt-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#B47D22] dark:text-[#E2B35B]">
              Loved Across Vizag
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Trusted Customer Reviews
            </h2>
          </div>
          {reviews.length === 0 ? (
            <div className="bg-white dark:bg-[#191513] p-8 rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] text-center text-xs text-[#6F6259] dark:text-stone-400">
              Verified customer reviews from completed orders will appear here live.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviews.slice(0, 6).map((rev, idx) => (
                <div
                  key={rev.id}
                  style={{ animationDelay: `${idx * 70}ms` }}
                  className="animate-card-rise bg-white dark:bg-[#191513] p-5 sm:p-6 rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] space-y-3 flex flex-col justify-between hover:border-[#C89236]/50 hover:shadow-lg transition-all duration-300"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1 text-[#E2B35B]">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-[#E2B35B]" />
                      ))}
                    </div>
                    <p className="text-xs text-[#4C413A] dark:text-stone-300 leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#F0E7DC] dark:border-[#29221E]">
                    <p className="font-bold text-xs">{rev.user_name}</p>
                    {rev.cake_name && (
                      <p className="text-[10px] font-semibold text-[#B47D22] dark:text-[#E2B35B] mt-0.5">
                        {rev.cake_name}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="pt-8 pb-6 border-t border-[#E8DFD3] dark:border-[#2C2420] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6F6259] dark:text-stone-400">
          <div className="flex items-center gap-3">
            <BrandLogo size={50} variant="seal" className="shadow-sm" />
            <div>
              <p className="font-display font-bold text-sm text-[#1C1613] dark:text-[#F8F3EC]">
                Nithya Bake Lab · Slice of Heaven
              </p>
              <p className="mt-0.5">
                Marripalem, Visakhapatnam – 530018 · FSSAI Registered Home Bakery
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <a href="tel:+919642188265" className="hover:text-[#B47D22] transition">
              +91 96421 88265
            </a>
            <a
              href="https://instagram.com/nithyabakelab_vizag"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#B47D22] transition"
            >
              Instagram
            </a>
            <a
              href="https://www.youtube.com/@i_am__arunamurali"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#B47D22] transition"
            >
              YouTube
            </a>
          </div>
        </footer>
      </main>

      {/* QUICK-VIEW CAKE & PER-ITEM REVIEWS MODAL */}
      {quickViewCake && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
          onClick={() => setQuickViewCake(null)}
        >
          <div
            className="relative bg-white dark:bg-[#191513] w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] overflow-hidden shadow-2xl animate-drawer-up flex flex-col max-h-[88dvh] sm:max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Always-pinned close button in the top-right corner */}
            <button
              type="button"
              onClick={() => setQuickViewCake(null)}
              aria-label="Close preview"
              className="btn-tactile absolute top-3.5 right-3.5 z-30 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-black/75 hover:bg-black/90 backdrop-blur-md text-white border border-white/20 shadow-lg"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <div className="relative shrink-0 h-48 sm:h-60 bg-[#F2EAE0] dark:bg-[#221C19] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={quickViewCake.image_url || FALLBACK_CAKE_IMAGE}
                alt={quickViewCake.name}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_CAKE_IMAGE;
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/25 pointer-events-none" />
              <span className="absolute bottom-3 left-3 z-10 px-3 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5" /> 100% Eggless Homemade
              </span>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4">
              <div>
                <p className="text-[11px] font-bold text-[#B47D22] dark:text-[#E2B35B] uppercase tracking-wider">
                  {quickViewCake.category}
                </p>
                <h3 className="font-display text-2xl font-bold mt-0.5">{quickViewCake.name}</h3>
                <p className="text-xs sm:text-sm text-[#6F6259] dark:text-stone-400 mt-1.5 leading-relaxed">
                  {quickViewCake.description}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {(quickViewCake.weight_options || []).map((opt, wIdx) => {
                  const tierPrice = opt.price ?? Math.round(quickViewCake.price * opt.multiplier);
                  return (
                    <button
                      type="button"
                      key={opt.label}
                      onClick={() =>
                        setSelectedWeights((prev) => ({ ...prev, [quickViewCake.id]: wIdx }))
                      }
                      className={`btn-tactile px-3 py-1.5 rounded-xl text-xs font-bold border ${
                        (selectedWeights[quickViewCake.id] ?? 0) === wIdx
                          ? 'border-[#C89236] bg-amber-50 text-[#8B5D14] dark:bg-amber-950/50 dark:text-amber-300'
                          : 'border-[#E8DFD3] dark:border-[#2C2420] text-[#6F6259] dark:text-stone-400'
                      }`}
                    >
                      {opt.label}
                      {user ? ` · ₹${tierPrice}` : ''}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#F0E7DC] dark:border-[#29221E]">
                {user ? (
                  <div>
                    <p className="font-display text-2xl font-extrabold">
                      ₹{getCakePrice(quickViewCake).price}
                    </p>
                    <p className="text-[11px] text-[#6F6259] dark:text-stone-400">
                      {getCakePrice(quickViewCake).label}
                    </p>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#BE2E50] dark:text-rose-400 hover:underline"
                  >
                    <Lock className="w-3.5 h-3.5" /> Login to view price
                  </Link>
                )}

                {user ? (
                  <button
                    type="button"
                    disabled={!quickViewCake.is_available}
                    onClick={() => {
                      addToCart(quickViewCake);
                      setQuickViewCake(null);
                    }}
                    className="btn-tactile btn-shine px-5 py-3 rounded-2xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
                  >
                    {quickViewCake.is_available ? 'Add to Cart' : 'Unavailable'}
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="btn-tactile btn-shine px-5 py-3 rounded-2xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
                  >
                    Login to Order
                  </Link>
                )}
              </div>

              <div className="pt-4 border-t border-[#F0E7DC] dark:border-[#29221E] space-y-3">
                <h4 className="font-display font-bold text-sm flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-[#E2B35B] text-[#E2B35B]" />
                  Reviews for {quickViewCake.name}
                </h4>
                {(() => {
                  const itemReviews = getReviewsForCake(quickViewCake.name);
                  if (itemReviews.length === 0) {
                    return (
                      <p className="text-xs text-[#6F6259] dark:text-stone-400 py-2">
                        No written reviews for this item yet. Order and rate it after delivery!
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                      {itemReviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="p-3 rounded-2xl bg-[#FBF8F3] dark:bg-[#231D1A] border border-[#E8DFD3] dark:border-[#2C2420] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs">{rev.user_name}</span>
                            <span className="flex items-center gap-0.5 text-[#E2B35B]">
                              {Array.from({ length: rev.rating }).map((_, i) => (
                                <Star key={i} className="w-3 h-3 fill-[#E2B35B]" />
                              ))}
                            </span>
                          </div>
                          <p className="text-xs text-[#4C413A] dark:text-stone-300 leading-relaxed">
                            &ldquo;{rev.comment}&rdquo;
                          </p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SWIGGY / ZOMATO STYLE FLOATING CHECKOUT + DISCARD CART BAR */}
      {user && cartCount > 0 && (
        <div
          key={cartBumpKey}
          className="fixed bottom-[calc(4.65rem+env(safe-area-inset-bottom))] md:bottom-5 left-3 right-3 md:left-4 md:right-4 z-40 max-w-xl mx-auto animate-cart-bump"
        >
          <div className="w-full bg-gradient-to-r from-[#1C1613] to-[#2E241E] dark:from-[#C89236] dark:to-[#E2B35B] text-[#F4D084] dark:text-[#110E0D] rounded-2xl px-3.5 py-3 sm:p-4 shadow-2xl border border-[#C89236]/50 flex items-center justify-between gap-2.5">
            <Link
              href="/checkout"
              className="flex items-center gap-3 min-w-0 flex-1"
            >
              <div className="w-10 h-10 rounded-xl bg-[#C89236]/20 dark:bg-[#110E0D]/15 border border-[#F4D084]/35 dark:border-[#110E0D]/20 text-[#F4D084] dark:text-[#110E0D] flex items-center justify-center shrink-0 shadow-xs">
                <ShoppingCart className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <div className="text-left min-w-0">
                <p className="text-[11px] opacity-90 font-semibold truncate">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} added · Eggless
                </p>
                <p className="font-display font-extrabold text-sm sm:text-base leading-tight">
                  ₹{cartTotal}
                  {discountAmount > 0 && (
                    <span className="ml-2 text-[11px] line-through opacity-60">
                      ₹{cartSubtotal}
                    </span>
                  )}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  clearCart();
                  toast.success('Cart discarded');
                }}
                aria-label="Discard cart"
                title="Discard cart"
                className="btn-tactile inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-rose-500/80 hover:text-white dark:bg-black/15 dark:hover:bg-rose-600 dark:hover:text-white text-xs font-bold transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Discard</span>
              </button>

              <Link
                href="/checkout"
                className="btn-tactile btn-shine inline-flex items-center gap-1.5 font-extrabold text-xs sm:text-sm bg-[#C89236] text-[#110E0D] dark:bg-[#110E0D] dark:text-[#F4D084] px-3.5 py-2 rounded-xl shadow-sm"
              >
                Checkout <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
