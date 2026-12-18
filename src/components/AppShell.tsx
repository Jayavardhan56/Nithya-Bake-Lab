'use client';

import Link, { useLinkStatus } from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Home,
  User,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  Tag,
  ChefHat,
  Menu,
  Package,
  ShoppingCart,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from './CartProvider';
import { NavbarActions } from './NavbarActions';
import { BrandLogo } from './BrandLogo';
import toast from 'react-hot-toast';

function NavPendingDots({ light }: { light?: boolean }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span className="inline-flex items-center gap-0.5 ml-1" aria-hidden>
      <span
        className={`w-1 h-1 rounded-full animate-dot-1 ${
          light ? 'bg-amber-200' : 'bg-[#C89236]'
        }`}
      />
      <span
        className={`w-1 h-1 rounded-full animate-dot-2 ${
          light ? 'bg-amber-200' : 'bg-[#C89236]'
        }`}
      />
      <span
        className={`w-1 h-1 rounded-full animate-dot-3 ${
          light ? 'bg-amber-200' : 'bg-[#C89236]'
        }`}
      />
    </span>
  );
}

function ProfileDropdown({
  user,
  role,
  displayName,
  avatarUrl,
  pathname,
  onLogout,
}: {
  user: ReturnType<typeof useAuth>['user'];
  role: ReturnType<typeof useAuth>['role'];
  displayName: string;
  avatarUrl?: string;
  pathname: string;
  onLogout: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  if (!user) {
    return (
      <Link
        href="/login"
        className="btn-tactile btn-shine flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#BE2E50] to-[#981D3B] text-white text-xs font-bold shadow-sm"
      >
        <LogIn className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Login / Sign Up</span>
        <span className="sm:hidden">Login</span>
        <NavPendingDots light />
      </Link>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        aria-expanded={menuOpen}
        aria-label="Account menu"
        title={displayName}
        className={`btn-tactile w-10 h-10 rounded-full flex items-center justify-center overflow-hidden border-2 transition shadow-sm ${
          menuOpen || pathname === '/profile'
            ? 'border-[#C89236] ring-2 ring-[#C89236]/30'
            : 'border-[#E8DFD3] dark:border-[#342B26] hover:border-[#C89236]'
        } bg-[#1C1613] text-[#F4D084]`}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="font-display font-extrabold text-sm">
            {displayName.charAt(0).toUpperCase()}
          </span>
        )}
      </button>

      {menuOpen && (
        <div className="absolute right-0 mt-2.5 w-64 rounded-3xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] shadow-2xl p-2 z-50 animate-drawer-up">
          <div className="px-3.5 py-3 border-b border-[#F0E7DC] dark:border-[#29221E] flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#1C1613] text-[#F4D084] flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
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
              <p className="font-bold text-xs truncate text-[#1C1613] dark:text-[#F8F3EC]">
                {displayName}
              </p>
              <p className="text-[11px] text-[#6F6259] dark:text-stone-400 truncate">
                {user.email}
              </p>
              {role !== 'user' && (
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-[#8B5D14] dark:text-amber-300 text-[9px] font-extrabold uppercase">
                  {role}
                </span>
              )}
            </div>
          </div>

          <div className="py-1.5 space-y-1">
            <Link
              href="/profile"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-[#1C1613] dark:text-stone-200 hover:bg-[#FBF8F3] dark:hover:bg-[#231D1A] transition"
            >
              <Package className="w-4 h-4 text-[#C89236]" />
              <span>Profile & My Orders</span>
            </Link>

            {role === 'admin' && (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-[#BE2E50] dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Studio</span>
              </Link>
            )}

            {(role === 'baker' || role === 'admin') && (
              <Link
                href="/baker"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-[#B47D22] dark:text-[#E2B35B] hover:bg-amber-50 dark:hover:bg-amber-950/30 transition"
              >
                <ChefHat className="w-4 h-4" />
                <span>Baker Studio</span>
              </Link>
            )}
          </div>

          <div className="pt-1.5 border-t border-[#F0E7DC] dark:border-[#29221E]">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, role, signOut } = useAuth();
  const { cartCount } = useCart();

  const handleSectionLink = (e: React.MouseEvent, sectionId: string) => {
    if (pathname === '/') {
      e.preventDefault();
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      e.preventDefault();
      router.push(`/#${sectionId}`);
    }
  };

  const handleLogout = async () => {
    await signOut();
    toast.success('Signed out');
    router.push('/');
  };

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'User';

  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined);

  const showStaffLink = role === 'admin' || role === 'baker';
  const staffHref = role === 'admin' ? '/admin' : '/baker';
  const staffLabel = role === 'admin' ? 'Admin Studio' : 'Baker Studio';
  const StaffIcon = role === 'admin' ? ShieldCheck : ChefHat;
  const isAdminRoute = pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F3] dark:bg-[#110E0D] overflow-x-clip">
      {/* DESKTOP TOP HEADER */}
      <header className="hidden md:block sticky top-0 z-40 backdrop-blur-xl bg-[#FBF8F3]/90 dark:bg-[#110E0D]/90 border-b border-[#E8DFD3] dark:border-[#2C2420]">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between gap-6">
          <Link href="/" className="group flex items-center gap-3 shrink-0">
            <BrandLogo
              size={50}
              variant="seal"
              className="shadow-md group-hover:scale-105 transition-transform duration-200"
            />
            <div>
              <p className="font-display font-bold text-base leading-tight text-[#1C1613] dark:text-[#F8F3EC]">
                Nithya Bake Lab
              </p>
              <p className="text-[11px] font-semibold text-[#B47D22] dark:text-[#E2B35B]">
                Slice of Heaven · Marripalem, Vizag
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5" aria-label="Desktop Navigation">
            <Link
              href="/"
              className={`btn-tactile flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold ${
                pathname === '/'
                  ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] shadow-sm'
                  : 'text-[#5C5048] dark:text-stone-300 hover:bg-[#EFE7DA] dark:hover:bg-[#221C19]'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Menu</span>
              <NavPendingDots light={pathname === '/'} />
            </Link>

            <Link
              href="/#offers"
              onClick={(e) => handleSectionLink(e, 'offers')}
              className="btn-tactile flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-[#5C5048] dark:text-stone-300 hover:bg-[#EFE7DA] dark:hover:bg-[#221C19]"
            >
              <Tag className="w-3.5 h-3.5 text-[#BE2E50] dark:text-rose-400" />
              <span>Offers</span>
            </Link>

            <Link
              href="/#services"
              onClick={(e) => handleSectionLink(e, 'services')}
              className="btn-tactile flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-[#5C5048] dark:text-stone-300 hover:bg-[#EFE7DA] dark:hover:bg-[#221C19]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C89236]" />
              <span>Occasions</span>
            </Link>

            {showStaffLink && (
              <Link
                href={staffHref}
                className={`btn-tactile flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold ${
                  isAdminRoute || pathname === '/baker'
                    ? 'bg-[#BE2E50] text-white shadow-sm'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-[#9A6816] dark:text-amber-300 border border-[#C89236]/40 hover:bg-amber-100 dark:hover:bg-amber-950/70'
                }`}
              >
                <StaffIcon className="w-3.5 h-3.5" />
                <span>{staffLabel}</span>
                <NavPendingDots light={isAdminRoute || pathname === '/baker'} />
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {user && cartCount > 0 && (
              <Link
                href="/checkout"
                aria-label={`Open cart with ${cartCount} items`}
                className="btn-tactile inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] border border-[#C89236]/40 shadow-sm hover:shadow-md"
                title="Go to Checkout"
              >
                <ShoppingCart className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#BE2E50] text-white text-[11px] font-extrabold flex items-center justify-center leading-none">
                  {cartCount}
                </span>
              </Link>
            )}
            <NavbarActions />
            <ProfileDropdown
              user={user}
              role={role}
              displayName={displayName}
              avatarUrl={avatarUrl}
              pathname={pathname}
              onLogout={handleLogout}
            />
          </div>
        </div>
      </header>

      {/* MOBILE TOP BAR */}
      <header className="md:hidden sticky top-0 z-40 backdrop-blur-xl bg-[#FBF8F3]/92 dark:bg-[#110E0D]/92 border-b border-[#E8DFD3] dark:border-[#2C2420] px-3.5 h-15 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <BrandLogo size={36} variant="seal" className="shadow-sm" />
          <div className="min-w-0">
            <span className="font-display font-bold text-sm block leading-none truncate text-[#1C1613] dark:text-[#F8F3EC]">
              Nithya Bake Lab
            </span>
            <span className="hidden min-[380px]:block text-[10px] text-[#B47D22] dark:text-[#E2B35B] font-semibold">
              Slice of Heaven
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-1.5 shrink-0">
          {user && cartCount > 0 && (
            <Link
              href="/checkout"
              aria-label={`Open cart with ${cartCount} items`}
              className="btn-tactile inline-flex items-center gap-1.5 px-2.5 h-9 rounded-full bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] border border-[#C89236]/45 shadow-sm shrink-0"
              title="Go to Checkout"
            >
              <ShoppingCart className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#BE2E50] text-white text-[10px] font-extrabold flex items-center justify-center leading-none">
                {cartCount}
              </span>
            </Link>
          )}
          <NavbarActions />
          <ProfileDropdown
            user={user}
            role={role}
            displayName={displayName}
            avatarUrl={avatarUrl}
            pathname={pathname}
            onLogout={handleLogout}
          />
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div
        className={`flex-1 md:pb-12 min-w-0 w-full ${
          user && cartCount > 0 && pathname === '/'
            ? 'pb-[calc(9.5rem+env(safe-area-inset-bottom))]'
            : 'pb-[calc(5.25rem+env(safe-area-inset-bottom))]'
        }`}
      >
        {children}
      </div>

      {/* CONSTANT MOBILE BOTTOM NAVIGATION BAR (Pinned across User, Baker & Admin dashboards) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 w-full bg-white/95 dark:bg-[#171311]/95 backdrop-blur-xl border-t border-[#E8DFD3] dark:border-[#2C2420] flex items-center justify-between gap-1 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      >
        <Link
          href="/"
          className={`btn-tactile flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl ${
            pathname === '/'
              ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] font-bold'
              : 'text-[#6F6259] dark:text-stone-400'
          }`}
        >
          <Menu className="w-4 h-4 shrink-0" />
          <span className="text-[10px] truncate">Menu</span>
        </Link>

        <Link
          href="/#offers"
          onClick={(e) => handleSectionLink(e, 'offers')}
          className="btn-tactile flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl text-[#6F6259] dark:text-stone-400"
        >
          <Tag className="w-4 h-4 shrink-0" />
          <span className="text-[10px] truncate">Offers</span>
        </Link>

        <Link
          href="/#services"
          onClick={(e) => handleSectionLink(e, 'services')}
          className="btn-tactile flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl text-[#6F6259] dark:text-stone-400"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="text-[10px] truncate">Occasions</span>
        </Link>

        {showStaffLink && (
          <Link
            href={staffHref}
            className={`btn-tactile flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl ${
              isAdminRoute || pathname === '/baker'
                ? 'bg-[#BE2E50] text-white font-bold'
                : 'text-[#B47D22] dark:text-[#E2B35B] font-semibold'
            }`}
          >
            <StaffIcon className="w-4 h-4 shrink-0" />
            <span className="text-[10px] truncate">{role === 'admin' ? 'Admin' : 'Baker'}</span>
          </Link>
        )}

        <Link
          href={user ? '/profile' : '/login'}
          className={`btn-tactile flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl ${
            pathname === '/profile' || pathname === '/login' || pathname === '/signup'
              ? 'bg-[#1C1613] text-[#F4D084] dark:bg-[#C89236] dark:text-[#110E0D] font-bold'
              : 'text-[#6F6259] dark:text-stone-400'
          }`}
        >
          {user ? <User className="w-4 h-4 shrink-0" /> : <LogIn className="w-4 h-4 shrink-0" />}
          <span className="text-[10px] truncate">{user ? 'Profile' : 'Login'}</span>
        </Link>
      </nav>
    </div>
  );
}
