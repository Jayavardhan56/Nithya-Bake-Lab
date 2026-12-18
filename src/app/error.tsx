'use client';

import { useEffect } from 'react';
import { RotateCcw, Home } from 'lucide-react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FBF8F3] dark:bg-[#110E0D]">
      <div className="max-w-md w-full bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-8 text-center shadow-lg space-y-4">
        <h2 className="font-display text-2xl font-bold">Something went wrong</h2>
        <p className="text-sm text-[#6F6259] dark:text-stone-400">
          We hit a small snag while loading this page. Please try again.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="btn-tactile btn-shine inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-xs font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Try Again
          </button>
          <Link
            href="/"
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E8DFD3] dark:border-[#2C2420] text-xs font-bold hover:bg-stone-100 dark:hover:bg-stone-900"
          >
            <Home className="w-3.5 h-3.5" /> Home
          </Link>
        </div>
      </div>
    </div>
  );
}
