'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ADMIN_EMAIL, resolveRoleFromAuth, useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  LogIn,
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Award,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { BouncingDots } from '@/components/BouncingDots';
import { BrandLogo } from '@/components/BrandLogo';

export default function LoginPage() {
  const router = useRouter();
  const { user, role } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // If already signed in, route smoothly to the user's destination
  useEffect(() => {
    if (!user) return;
    if (role === 'admin') router.replace('/admin');
    else if (role === 'baker') router.replace('/baker');
  }, [user, role, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice(null);
    const cleanEmail = email.trim().toLowerCase();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setAuthNotice(
            cleanEmail === ADMIN_EMAIL
              ? 'Admin email is waiting confirmation in Supabase Auth. Run supabase-setup.sql in your Supabase SQL Editor to confirm admin@bakelab.com, then sign in again.'
              : 'Please confirm your email address from the link sent to your inbox before signing in.'
          );
          toast.error('Email not confirmed yet.');
          return;
        }

        toast.error(error.message);
        return;
      }

      if (data.user) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();

        const targetRole = resolveRoleFromAuth(data.user, prof?.role);

        if (cleanEmail === ADMIN_EMAIL) {
          await supabase.from('profiles').upsert(
            {
              id: data.user.id,
              full_name: 'Aruna (Admin)',
              role: 'admin',
            },
            { onConflict: 'id' }
          );
        }

        toast.success(
          targetRole === 'admin'
            ? 'Welcome back, Admin!'
            : targetRole === 'baker'
              ? 'Welcome to Baker Studio!'
              : 'Welcome back!'
        );

        if (targetRole === 'admin') {
          router.push('/admin');
        } else if (targetRole === 'baker') {
          router.push('/baker');
        } else {
          router.push('/');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your email address.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      setResetSent(true);
      toast.success('Password reset email sent!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FBF8F3] dark:bg-[#110E0D] overflow-x-hidden">
      {/* LEFT HALF: Full-Height Animated Brand Showcase */}
      <div className="lg:col-span-6 min-w-0 bg-[#130F0D] text-[#F8F3EC] p-6 sm:p-12 xl:p-16 flex flex-col justify-between relative overflow-hidden">
        {/* Trending Aurora Morphing Ambient Glows */}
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

      {/* RIGHT HALF: Spacious Full-Height Auth Form */}
      <div className="lg:col-span-6 min-w-0 flex items-center justify-center p-6 sm:p-12 xl:p-16">
        <div className="w-full max-w-md space-y-6 animate-slide-right">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1C1613] dark:text-[#F8F3EC]">
              {resetMode ? 'Reset Password' : 'Welcome Back'}
            </h1>
            <p className="text-sm text-[#6F6259] dark:text-stone-400 mt-1.5">
              {resetMode
                ? 'Enter your registered email and we will send a reset link.'
                : 'Sign in with Google or your email to unlock prices, offers, and live tracking.'}
            </p>
          </div>

          {authNotice && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/60 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200 animate-fade-in">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p className="leading-relaxed">{authNotice}</p>
            </div>
          )}

          {!resetMode ? (
            <>
              <GoogleAuthButton label="Continue with Google" />

              <div className="relative flex items-center">
                <div className="flex-grow border-t border-[#E8DFD3] dark:border-[#2C2420]" />
                <span className="shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-[#8C7E73] dark:text-stone-500">
                  or sign in with email
                </span>
                <div className="flex-grow border-t border-[#E8DFD3] dark:border-[#2C2420]" />
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#4C413A] dark:text-stone-300">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#8C7E73] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/45 focus:border-[#C89236] shadow-sm transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#4C413A] dark:text-stone-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(true);
                        setResetSent(false);
                        setAuthNotice(null);
                      }}
                      className="text-xs font-bold text-[#B47D22] dark:text-[#E2B35B] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8C7E73] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-11 pr-12 py-3.5 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/45 focus:border-[#C89236] shadow-sm transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#8C7E73] hover:text-[#1C1613] dark:hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  disabled={loading}
                  type="submit"
                  className="btn-tactile btn-shine w-full py-4 rounded-2xl bg-gradient-to-r from-[#1C1613] to-[#2F2520] dark:from-[#C89236] dark:to-[#E2B35B] text-[#F4D084] dark:text-[#110E0D] font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl disabled:opacity-70"
                >
                  {loading ? (
                    <BouncingDots size="sm" tone="gold" label="Signing in..." />
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Sign In</span>
                    </>
                  )}
                </button>
              </form>
            </>
          ) : resetSent ? (
            <div className="p-6 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold">Reset link sent to {email}</p>
              <p className="text-xs text-[#6F6259] dark:text-stone-400">
                Check your inbox (and spam folder) for instructions to reset your password.
              </p>
              <button
                type="button"
                onClick={() => setResetMode(false)}
                className="btn-tactile px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Back to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8C7E73] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/45"
                />
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setResetMode(false)}
                  className="btn-tactile flex-1 py-3.5 rounded-2xl border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  disabled={loading}
                  type="submit"
                  className="btn-tactile btn-shine flex-1 py-3.5 rounded-2xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold flex items-center justify-center"
                >
                  {loading ? <BouncingDots size="sm" tone="gold" /> : 'Send Reset Link'}
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-xs text-[#6F6259] dark:text-stone-400">
            New to Nithya Bake Lab?{' '}
            <Link
              href="/signup"
              className="text-[#BE2E50] dark:text-rose-400 font-bold hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
