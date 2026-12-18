'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import {
  ArrowLeft,
  Award,
  Sparkles,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { BrandLogo } from '@/components/BrandLogo';

export default function LoginPage() {
  const router = useRouter();
  const { user, role } = useAuth();

  // If already signed in, route smoothly to the user's dashboard
  useEffect(() => {
    if (!user) return;
    if (role === 'admin') router.replace('/admin');
    else if (role === 'baker') router.replace('/baker');
    else router.replace('/');
  }, [user, role, router]);

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FBF8F3] dark:bg-[#110E0D] overflow-x-hidden">
      {/* LEFT HALF: Full-Height Animated Brand Showcase */}
      <div className="lg:col-span-6 min-w-0 bg-[#130F0D] text-[#F8F3EC] p-6 sm:p-12 xl:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="animate-aurora absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#C89236]/20 blur-3xl pointer-events-none" />
        <div className="animate-aurora-reverse absolute -bottom-28 -left-24 w-96 h-96 rounded-full bg-[#BE2E50]/20 blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#F4D084 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative z-10 flex items-center justify-between animate-slide-left">
          <Link
            href="/"
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold backdrop-blur-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E2B35B]">
            <MapPin className="w-3.5 h-3.5" /> Marripalem, Vizag
          </span>
        </div>

        <div className="relative z-10 my-10 lg:my-0 space-y-7 animate-slide-left">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            <BrandLogo
              size={88}
              variant="seal"
              className="shadow-2xl animate-pulse-gold"
            />
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E2B35B]">
                Slice of Heaven
              </p>
              <h2 className="font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold leading-tight">
                Nithya Bake Lab
              </h2>
            </div>
          </div>

          <p className="text-stone-300 text-sm sm:text-base max-w-lg leading-relaxed">
            100% Eggless homemade celebration & custom theme cakes baked fresh daily by{' '}
            <strong className="text-white">Aruna</strong> in Visakhapatnam.
          </p>

          {/* Floating Glassmorphic Feature Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-xl">
            <div className="animate-float-slow bg-white/[0.06] backdrop-blur-md border border-[#C89236]/30 rounded-2xl p-4 space-y-1">
              <div className="flex items-center gap-2 text-[#F4D084] text-xs font-bold">
                <Award className="w-4 h-4" /> FSSAI Registered
              </div>
              <p className="text-[11px] text-stone-300">
                Hygienic home-kitchen craft with pure ingredients.
              </p>
            </div>

            <div className="animate-float-delayed bg-white/[0.06] backdrop-blur-md border border-white/15 rounded-2xl p-4 space-y-1">
              <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
                <Sparkles className="w-4 h-4" /> Live Order Tracking
              </div>
              <p className="text-[11px] text-stone-300">
                Unlock cake prices, promo codes & real-time updates.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-white/10 text-xs text-stone-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#E2B35B]" /> Unified Customer, Baker & Admin
            Portal
          </span>
          <span>+91 96421 88265</span>
        </div>
      </div>

      {/* RIGHT HALF: Clean Google-Only Sign In */}
      <div className="lg:col-span-6 min-w-0 flex items-center justify-center p-6 sm:p-12 xl:p-16">
        <div className="w-full max-w-md space-y-7 animate-slide-right">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 text-[#8B5D14] dark:text-amber-300 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" /> Secure Google Sign-In
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1C1613] dark:text-[#F8F3EC]">
              Welcome Back
            </h1>
            <p className="text-sm text-[#6F6259] dark:text-stone-400 leading-relaxed">
              Sign in with Google to unlock live cake pricing, apply festive promo offers, or open your Baker / Admin dashboard automatically.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] shadow-lg space-y-4">
            <GoogleAuthButton label="Continue with Google" />
            <p className="text-[11px] text-center text-[#6F6259] dark:text-stone-400 leading-relaxed">
              Passwordless authentication powered by Google OAuth. Customers, Bakers & Admin are routed automatically upon sign-in.
            </p>
          </div>

          <p className="text-center text-xs text-[#6F6259] dark:text-stone-400">
            New to Nithya Bake Lab?{' '}
            <Link
              href="/signup"
              className="text-[#BE2E50] dark:text-rose-400 font-bold hover:underline"
            >
              Sign up with Google
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
