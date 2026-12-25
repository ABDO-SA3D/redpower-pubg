import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface ShimmerButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  shimmerColor?: string;
}

/**
 * Magic UI `ShimmerButton` — refined crimson/gold executive CTA with subtle sheen sweep.
 */
export function ShimmerButton({
  children,
  className,
  shimmerColor = 'rgba(255,255,255,0.28)',
  ...props
}: ShimmerButtonProps) {
  return (
    <button
      {...props}
      className={cn(
        'tap-press btn-crimson-gradient group relative inline-flex min-h-[38px] items-center justify-center gap-1.5 overflow-hidden rounded-xl px-4 text-xs font-extrabold text-white shadow-sm transition-all hover:shadow-md disabled:opacity-50',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        style={{ backgroundImage: `linear-gradient(90deg, transparent, ${shimmerColor}, transparent)` }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
}
