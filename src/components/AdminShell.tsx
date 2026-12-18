'use client';

import Link, { useLinkStatus } from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { AppShell } from './AppShell';
import { PageLoader } from './BouncingDots';
import {
  ShieldCheck,
  BarChart3,
  Package,
  CakeSlice,
  Tag,
  Users,
  Settings,
  ChefHat,
  Lock,
  ChevronDown,
} from 'lucide-react';

const ADMIN_NAV = [
  { href: '/admin', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/orders', label: 'Orders', icon: Package },
  { href: '/admin/menu', label: 'Menu', icon: CakeSlice },
  { href: '/admin/offers', label: 'Offers', icon: Tag },
  { href: '/admin/users', label: 'Users & Bakers', icon: Users },
  { href: '/admin/settings', label: 'Store Stats', icon: Settings },
];

function AdminNavPending({ active }: { active: boolean }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span className="inline-flex items-center gap-0.5 ml-1" aria-hidden>
      <span
        className={`w-1 h-1 rounded-full animate-dot-1 ${
          active ? 'bg-[#F4D084]' : 'bg-[#C89236]'
        }`}
      />
      <span
        className={`w-1 h-1 rounded-full animate-dot-2 ${
          active ? 'bg-[#F4D084]' : 'bg-[#C89236]'
        }`}
      />
      <span
        className={`w-1 h-1 rounded-full animate-dot-3 ${
          active ? 'bg-[#F4D084]' : 'bg-[#C89236]'
        }`}
      />
    </span>
  );
}

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <AppShell>
        <PageLoader title="Verifying Admin access..." />
      </AppShell>
    );
  }

  if (!user || role !== 'admin') {
    return (
      <AppShell>
        <div className="min-h-[75vh] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-8 text-center shadow-lg space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-[#BE2E50] dark:text-rose-400 flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="font-display text-2xl font-bold">Admin Access Only</h1>
            <p className="text-xs text-[#6F6259] dark:text-stone-400 leading-relaxed">
              This executive dashboard is restricted to the Nithya Bake Lab permanent administrator Google account. Sign in with Google to continue.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="btn-tactile btn-shine px-5 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
              >
                Sign In as Admin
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

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#1C1613] dark:bg-[#C89236]/20 text-[#F4D084] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">{title}</h1>
              {subtitle && (
                <p className="text-xs text-[#6F6259] dark:text-stone-400">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/baker"
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] bg-white dark:bg-[#191513] text-xs font-bold"
            >
              <ChefHat className="w-3.5 h-3.5 text-[#C89236]" /> Baker View
            </Link>
            {actions}
          </div>
        </div>

        {/* Mobile Section Dropdown + Desktop Multi-Page Admin Navigation */}
        <div className="md:hidden relative w-full">
          <label htmlFor="admin-nav-select" className="sr-only">
            Switch Admin Studio Page
          </label>
          <select
            id="admin-nav-select"
            value={pathname}
            onChange={(e) => router.push(e.target.value)}
            className="w-full appearance-none pl-4 pr-10 py-3 rounded-2xl bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] text-xs font-extrabold shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/50"
          >
            {ADMIN_NAV.map((item) => (
              <option key={item.href} value={item.href}>
                Section: {item.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#F4D084] dark:text-[#110E0D] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
        </div>

        <nav
          aria-label="Admin Studio Pages"
          className="hidden md:flex flex-wrap items-center gap-2 w-full"
        >
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`btn-tactile shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap ${
                  active
                    ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] shadow-sm'
                    : 'bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-[#6F6259] dark:text-stone-400 hover:border-[#C89236]/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
                <AdminNavPending active={active} />
              </Link>
            );
          })}
        </nav>

        {children}
      </div>
    </AppShell>
  );
}
