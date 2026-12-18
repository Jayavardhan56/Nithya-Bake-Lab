'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ADMIN_EMAIL } from '@/hooks/useAuth';
import { PageLoader } from '@/components/BouncingDots';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const finalizeAuth = async (
      userId: string,
      email: string,
      fullName: string,
      phone: string
    ) => {
      const isPermanentAdmin = email.toLowerCase() === ADMIN_EMAIL;

      if (isPermanentAdmin) {
        try {
          await supabase.rpc('claim_permanent_admin');
        } catch {
          // Safe fallback before RPC is installed in Supabase
        }
        await supabase.from('profiles').upsert(
          {
            id: userId,
            full_name: fullName,
            phone,
            role: 'admin',
          },
          { onConflict: 'id' }
        );
      }

      const { data: existing } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle();

      if (!existing && !isPermanentAdmin) {
        await supabase.from('profiles').insert({
          id: userId,
          full_name: fullName,
          phone,
          role: 'user',
        });
      }

      if (!mounted) return;
      toast.success(
        isPermanentAdmin ? 'Welcome back, Admin!' : 'Welcome to Nithya Bake Lab!'
      );
      if (isPermanentAdmin) {
        router.replace('/admin');
      } else if (existing?.role === 'baker') {
        router.replace('/baker');
      } else {
        router.replace('/');
      }
    };

    const run = async () => {
      const params = new URLSearchParams(window.location.search);
      const urlError = params.get('error_description') || params.get('error');
      if (urlError) {
        if (mounted) setErrorMsg(urlError);
        return;
      }

      const { data, error } = await supabase.auth.getSession();
      if (error) {
        if (mounted) setErrorMsg(error.message);
        return;
      }

      if (data.session?.user) {
        const meta = data.session.user.user_metadata || {};
        const userEmail = data.session.user.email || '';
        const name =
          meta.full_name ||
          meta.name ||
          userEmail.split('@')[0] ||
          'Valued Customer';
        await finalizeAuth(data.session.user.id, userEmail, name, meta.phone || '');
        return;
      }

      // Listen briefly in case URL hash/code exchange finishes asynchronously
      const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          listener.subscription.unsubscribe();
          const meta = session.user.user_metadata || {};
          const userEmail = session.user.email || '';
          const name =
            meta.full_name ||
            meta.name ||
            userEmail.split('@')[0] ||
            'Valued Customer';
          await finalizeAuth(session.user.id, userEmail, name, meta.phone || '');
        }
      });

      setTimeout(() => {
        if (mounted) {
          listener.subscription.unsubscribe();
          setErrorMsg('Sign-in session could not be verified. Please try logging in again.');
        }
      }, 8000);
    };

    run();

    return () => {
      mounted = false;
    };
  }, [router]);

  if (errorMsg) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#FCF9F6] dark:bg-[#120D0C]">
        <div className="max-w-md w-full bg-white dark:bg-[#1C1413] rounded-3xl border border-[#EDE5DF] dark:border-[#2E2220] p-8 text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-[#B52647] dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold">Authentication Issue</h1>
          <p className="text-xs text-[#6E5D58] dark:text-stone-400 leading-relaxed">{errorMsg}</p>
          <Link
            href="/login"
            className="btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C83254] to-[#9E1C3B] text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF8F3] dark:bg-[#110E0D]">
      <PageLoader fullScreen title="Signing you in..." subtitle="Securing your Nithya Bake Lab session" />
    </div>
  );
}
