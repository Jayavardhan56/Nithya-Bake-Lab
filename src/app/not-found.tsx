import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FBF8F3] dark:bg-[#110E0D]">
      <div className="max-w-md w-full bg-white dark:bg-[#191513] rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-8 text-center shadow-lg space-y-4">
        <BrandLogo size={84} variant="seal" className="mx-auto rounded-full shadow-md" />
        <h1 className="font-display text-2xl font-bold">Page Not Found</h1>
        <p className="text-sm text-[#6F6259] dark:text-stone-400">
          Oops! The page you&apos;re looking for isn&apos;t on our menu. Let&apos;s head back to Nithya Bake Lab.
        </p>
        <Link
          href="/"
          className="btn-tactile btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-[#F4D084] dark:text-[#110E0D] text-sm font-bold shadow-md"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Menu
        </Link>
      </div>
    </div>
  );
}
