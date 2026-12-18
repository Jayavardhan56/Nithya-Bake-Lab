'use client';

interface BrandLogoProps {
  size?: number;
  variant?: 'icon' | 'seal';
  className?: string;
}

/**
 * High-resolution Nithya Bake Lab circular emblem derived from the brand sticker.
 */
export function BrandLogo({
  size = 48,
  className = '',
}: BrandLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt="Nithya Bake Lab — Slice of Heaven"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-full object-contain shrink-0 select-none ${className}`}
    />
  );
}
