'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ADMIN_EMAIL, useAuth } from '@/hooks/useAuth';
import { UserProfile, UserRole } from '@/types';
import { AdminShell } from '@/components/AdminShell';
import { BouncingDots } from '@/components/BouncingDots';
import toast from 'react-hot-toast';
import {
  Search,
  Trash2,
  ChefHat,
  ShieldOff,
  Users,
  RefreshCw,
  ChevronDown,
} from 'lucide-react';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        toast.error(error.message || 'Could not load user profiles.');
        return;
      }
      if (data) setUsersList(data as UserProfile[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchUsers();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  const setUserRole = async (target: UserProfile, nextRole: UserRole) => {
    if (target.id === currentUser?.id && nextRole !== 'admin') {
      toast.error('You cannot revoke your own active Admin role.');
      return;
    }
    if (target.email?.toLowerCase() === ADMIN_EMAIL && nextRole !== 'admin') {
      toast.error('The permanent administrator role cannot be revoked.');
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ role: nextRole })
      .eq('id', target.id);

    if (error) {
      toast.error('Could not update access role.');
      return;
    }

    setUsersList((prev) =>
      prev.map((u) => (u.id === target.id ? { ...u, role: nextRole } : u))
    );

    if (nextRole === 'baker') {
      toast.success(`Assigned Baker access to ${target.full_name || 'user'}`);
    } else if (nextRole === 'user') {
      toast.success(`Revoked elevated access for ${target.full_name || 'user'}`);
    } else {
      toast.success(`Granted Admin access to ${target.full_name || 'user'}`);
    }
  };

  const deleteUserProfile = async (profileId: string) => {
    const target = usersList.find((u) => u.id === profileId);
    if (profileId === currentUser?.id || target?.email?.toLowerCase() === ADMIN_EMAIL) {
      toast.error('You cannot delete the permanent administrator profile.');
      return;
    }
    const { error } = await supabase.from('profiles').delete().eq('id', profileId);
    if (error) {
      toast.error('Failed to delete user.');
      return;
    }
    setUsersList((prev) => prev.filter((u) => u.id !== profileId));
    setConfirmDeleteId(null);
    toast.success('User removed');
  };

  const counts = useMemo(
    () => ({
      all: usersList.length,
      user: usersList.filter((u) => u.role === 'user').length,
      baker: usersList.filter((u) => u.role === 'baker').length,
      admin: usersList.filter((u) => u.role === 'admin').length,
    }),
    [usersList]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return usersList.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesQuery =
        !q ||
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [usersList, searchQuery, roleFilter]);

  return (
    <AdminShell
      title="Users & Baker Access"
      subtitle="Assign baker permissions, revoke elevated access, or remove accounts"
      actions={
        <button
          type="button"
          onClick={fetchUsers}
          className="btn-tactile p-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] bg-white dark:bg-[#191513]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      }
    >
      {/* Role Summary & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Clean Dropdown on Mobile */}
        <div className="md:hidden relative w-full">
          <label htmlFor="admin-users-role-filter" className="sr-only">
            Filter Users by Role
          </label>
          <select
            id="admin-users-role-filter"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
            className="w-full appearance-none pl-4 pr-10 py-3 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold text-[#1C1613] dark:text-[#F8F3EC] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C89236]/45"
          >
            <option value="all">Role: All Users ({counts.all})</option>
            <option value="baker">Role: Bakers ({counts.baker})</option>
            <option value="user">Role: Customers ({counts.user})</option>
            <option value="admin">Role: Admins ({counts.admin})</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#8C7E73] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
        </div>

        <div className="hidden md:flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'baker', label: `Bakers (${counts.baker})` },
              { id: 'user', label: `Customers (${counts.user})` },
              { id: 'admin', label: `Admins (${counts.admin})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`btn-tactile shrink-0 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border ${
                roleFilter === tab.id
                  ? 'bg-[#1C1613] text-[#F4D084] border-[#1C1613] dark:bg-[#C89236] dark:text-[#110E0D] dark:border-[#C89236]'
                  : 'bg-white dark:bg-[#191513] border-[#E8DFD3] dark:border-[#2C2420] text-[#6F6259] dark:text-stone-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#8C7E73] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, phone, or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-[#191513] border border-[#E8DFD3] dark:border-[#2C2420] text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-10 flex justify-center">
          <BouncingDots size="md" tone="primary" label="Loading user accounts..." />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-10 text-center space-y-2">
          <Users className="w-8 h-8 mx-auto text-[#C89236]" />
          <p className="font-bold text-sm">No matching users found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredUsers.map((u) => {
            const isSelf = u.id === currentUser?.id;
            return (
              <div
                key={u.id}
                className="bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#1C1613] dark:bg-[#C89236]/20 text-[#F4D084] flex items-center justify-center font-bold text-sm shrink-0">
                    {(u.full_name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm truncate">
                        {u.full_name || 'Unnamed User'}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          u.role === 'admin'
                            ? 'bg-rose-100 text-[#BE2E50] dark:bg-rose-950/60 dark:text-rose-300'
                            : u.role === 'baker'
                              ? 'bg-amber-100 text-[#9A6816] dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>
                    <p className="text-xs text-[#6F6259] dark:text-stone-400 truncate mt-0.5">
                      {u.phone || 'No phone'}
                      {u.email ? ` · ${u.email}` : ''}
                    </p>
                  </div>
                </div>

                {/* Explicit Assign Baker / Revoke Access / Remove Controls */}
                {!isSelf && (
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {u.role === 'user' && (
                      <button
                        type="button"
                        onClick={() => setUserRole(u, 'baker')}
                        className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-[#C89236]/50 text-[#8B5D14] dark:text-amber-300 text-xs font-bold"
                      >
                        <ChefHat className="w-3.5 h-3.5" /> Assign Baker
                      </button>
                    )}

                    {(u.role === 'baker' || u.role === 'admin') && (
                      <button
                        type="button"
                        onClick={() => setUserRole(u, 'user')}
                        className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-xs font-bold"
                      >
                        <ShieldOff className="w-3.5 h-3.5" /> Revoke Access
                      </button>
                    )}

                    {confirmDeleteId === u.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => deleteUserProfile(u.id)}
                          className="btn-tactile px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[10px] font-bold"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="btn-tactile px-2 py-1.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] text-[10px] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(u.id)}
                        aria-label={`Delete ${u.full_name || 'user'}`}
                        className="btn-tactile p-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
