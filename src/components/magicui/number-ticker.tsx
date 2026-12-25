import { useEffect, useRef } from 'react';
import { useMotionValue, useSpring } from 'motion/react';
import { cn } from '../../lib/cn';

interface NumberTickerProps {
  value: number;
  decimalPlaces?: number;
  className?: string;
  suffix?: string;
  prefix?: string;
}

/**
 * Magic UI `NumberTicker` — smooth spring-driven tabular numeric counter.
 */
export function NumberTicker({
  value,
  decimalPlaces = 0,
  className,
  suffix = '',
  prefix = '',
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, {
    damping: 42,
    stiffness: 180,
  });

  useEffect(() => {
    motionValue.set(Number.isFinite(value) ? value : 0);
  }, [motionValue, value]);

  useEffect(() => {
    const unsub = springValue.on('change', (latest) => {
      if (ref.current) {
        const formatted = Intl.NumberFormat('en-US', {
          minimumFractionDigits: decimalPlaces,
          maximumFractionDigits: decimalPlaces,
        }).format(Number(latest.toFixed(decimalPlaces)));
        ref.current.textContent = `${prefix}${formatted}${suffix}`;
      }
    });
    return () => unsub();
  }, [springValue, decimalPlaces, prefix, suffix]);

  return (
    <span ref={ref} className={cn('font-mono-num inline-block tabular-nums', className)}>
      {prefix}
      {value.toLocaleString('en-US')}
      {suffix}
    </span>
  );
}
