'use client';

import { BrandLogo } from './BrandLogo';

interface BouncingDotsProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'primary' | 'white' | 'gold' | 'muted';
  label?: string;
}

const SIZE_MAP = {
  sm: 'w-1.5 h-1.5',
  md: 'w-2.5 h-2.5',
  lg: 'w-3.5 h-3.5',
};

const GAP_MAP = {
  sm: 'gap-1',
  md: 'gap-1.5',
  lg: 'gap-2.5',
};

const TONE_MAP = {
  primary: 'bg-[#C89236] dark:bg-amber-400',
  white: 'bg-white',
  gold: 'bg-[#E2B35B]',
  muted: 'bg-[#6F6259] dark:bg-stone-400',
};

export function BouncingDots({
  size = 'md',
  tone = 'primary',
  label,
}: BouncingDotsProps) {
  const dotClass = `${SIZE_MAP[size]} ${TONE_MAP[tone]} rounded-full inline-block`;

  return (
    <span className="inline-flex items-center gap-2.5" role="status" aria-live="polite">
      <span className={`inline-flex items-center ${GAP_MAP[size]} py-1`}>
        <span className={`${dotClass} animate-dot-1`} />
        <span className={`${dotClass} animate-dot-2`} />
        <span className={`${dotClass} animate-dot-3`} />
      </span>
      {label ? (
        <span className="text-xs font-semibold tracking-wide opacity-90">{label}</span>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </span>
  );
}

export function PageLoader({
  title = 'Preparing fresh bakes...',
  subtitle = 'Nithya Bake Lab · Slice of Heaven',
  fullScreen = false,
}: {
  title?: string;
  subtitle?: string;
  fullScreen?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center px-6 text-center animate-fade-in ${
        fullScreen ? 'min-h-screen' : 'min-h-[65vh]'
      }`}
    >
      <div className="relative flex flex-col items-center gap-4 p-8 rounded-3xl bg-white/95 dark:bg-[#191513]/95 border border-[#E8DFD3] dark:border-[#2C2420] shadow-xl backdrop-blur-md">
        <BrandLogo size={76} variant="seal" className="rounded-full animate-pulse-gold" />
        <BouncingDots size="lg" tone="primary" />
        <div className="space-y-1">
          <p className="font-display text-sm font-bold text-[#1C1613] dark:text-[#F8F3EC]">
            {title}
          </p>
          <p className="text-[11px] text-[#6F6259] dark:text-stone-400">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}
