'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { supabase } from '@/lib/supabase';
import { User } from '@supabase/supabase-js';
import { UserProfile, UserRole } from '@/types';

export const ADMIN_EMAIL = 'jayavardhankonathala@gmail.com';
const LEGACY_ADMIN_EMAIL = 'admin@bakelab.com';

export function resolveRoleFromAuth(authUser: User | null, dbRole?: string | null): UserRole {
  if (!authUser) return 'user';
  const email = authUser.email?.toLowerCase() ?? '';
  if (email === ADMIN_EMAIL) return 'admin';
  if (email === LEGACY_ADMIN_EMAIL) return 'user';
  if (dbRole === 'baker') return 'baker';
  if (authUser.user_metadata?.role === 'baker') return 'baker';
  return 'user';
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole>('user');
  const [loading, setLoading] = useState(true);
  const lastSyncedUserId = useRef<string | null>(null);

  const syncProfile = useCallback(async (authUser: User | null, force = false) => {
    if (!authUser) {
      lastSyncedUserId.current = null;
      setProfile(null);
      setRole('user');
      return;
    }

    if (!force && lastSyncedUserId.current === authUser.id) {
      return;
    }
    lastSyncedUserId.current = authUser.id;

    try {
      const isPermanentAdmin = authUser.email?.toLowerCase() === ADMIN_EMAIL;

      if (isPermanentAdmin) {
        try {
          await supabase.rpc('claim_permanent_admin');
        } catch {
          // Safe fallback before SQL migration RPC is installed
        }
      }

      const { data: existing } = await supabase
        .from('profiles')
        .select('id, full_name, phone, role, created_at')
        .eq('id', authUser.id)
        .maybeSingle();

      if (existing) {
        const resolved = resolveRoleFromAuth(authUser, existing.role);
        if (isPermanentAdmin && existing.role !== 'admin') {
          await supabase.from('profiles').update({ role: 'admin' }).eq('id', authUser.id);
        }
        setProfile({
          ...(existing as UserProfile),
          email: authUser.email ?? undefined,
          role: resolved,
        });
        setRole(resolved);
        return;
      }

      const meta = authUser.user_metadata || {};
      const fallbackName =
        meta.full_name || meta.name || authUser.email?.split('@')[0] || 'Valued Customer';
      const fallbackPhone = meta.phone || '';
      const resolved = resolveRoleFromAuth(authUser);

      const { data: inserted } = await supabase
        .from('profiles')
        .upsert(
          {
            id: authUser.id,
            full_name: fallbackName,
            phone: fallbackPhone,
            role: resolved,
          },
          { onConflict: 'id' }
        )
        .select('id, full_name, phone, role, created_at')
        .maybeSingle();

      if (inserted) {
        const finalRole = resolveRoleFromAuth(authUser, inserted.role);
        setProfile({
          ...(inserted as UserProfile),
          email: authUser.email ?? undefined,
          role: finalRole,
        });
        setRole(finalRole);
      } else {
        setProfile({
          id: authUser.id,
          full_name: fallbackName,
          phone: fallbackPhone,
          email: authUser.email ?? undefined,
          role: resolved,
        });
        setRole(resolved);
      }
    } catch {
      const fallbackRole = resolveRoleFromAuth(authUser);
      setProfile({
        id: authUser.id,
        full_name: authUser.email?.split('@')[0] || 'User',
        phone: '',
        email: authUser.email ?? undefined,
        role: fallbackRole,
      });
      setRole(fallbackRole);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!active) return;
        const authUser = session?.user ?? null;
        setUser(authUser);
        if (authUser) setRole(resolveRoleFromAuth(authUser));
        await syncProfile(authUser);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const authUser = session?.user ?? null;
      setUser(authUser);
      if (authUser) {
        setRole((prev) => {
          const immediate = resolveRoleFromAuth(authUser);
          return immediate !== 'user' ? immediate : prev;
        });
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void syncProfile(authUser, event === 'SIGNED_IN');
      } else if (event === 'SIGNED_OUT') {
        void syncProfile(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [syncProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    lastSyncedUserId.current = null;
    setUser(null);
    setProfile(null);
    setRole('user');
  }, []);

  const refreshProfile = useCallback(async () => {
    await syncProfile(user, true);
  }, [syncProfile, user]);

  return (
    <AuthContext.Provider
      value={{ user, profile, role, loading, signOut, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
