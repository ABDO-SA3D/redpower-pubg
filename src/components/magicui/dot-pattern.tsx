import { useId } from 'react';
import { cn } from '../../lib/cn';

interface DotPatternProps {
  width?: number;
  height?: number;
  cr?: number;
  className?: string;
}

/**
 * Magic UI `DotPattern` — subtle architectural dot grid backdrop for War Room & Mesh views.
 */
export function DotPattern({
  width = 18,
  height = 18,
  cr = 1.1,
  className,
}: DotPatternProps) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 h-full w-full fill-[#14171F]/[0.1] dark:fill-white/[0.08]',
        className,
      )}
    >
      <defs>
        <pattern
          id={id}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          patternContentUnits="userSpaceOnUse"
        >
          <circle cx={width / 2} cy={height / 2} r={cr} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${id})`} />
    </svg>
  );
}
