import { useCallback, useEffect, type MouseEvent, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue } from 'motion/react';
import { cn } from '../../lib/cn';

interface MagicCardProps {
  children: ReactNode;
  className?: string;
  gradientSize?: number;
  gradientColor?: string;
  gradientOpacity?: number;
  gradientFrom?: string;
  gradientTo?: string;
  onClick?: () => void;
  testId?: string;
}

/**
 * Magic UI `MagicCard` — interactive cursor-tracking spotlight surface & luminous border
 * tuned cleanly for both Light Mode (cool pearl) and Dark Mode (obsidian).
 */
export function MagicCard({
  children,
  className,
  gradientSize = 220,
  gradientColor = 'rgba(181, 20, 28, 0.14)',
  gradientOpacity = 0.85,
  gradientFrom = '#B5141C',
  gradientTo = '#DFB962',
  onClick,
  testId,
}: MagicCardProps) {
  const mouseX = useMotionValue(-gradientSize);
  const mouseY = useMotionValue(-gradientSize);

  const reset = useCallback(() => {
    mouseX.set(-gradientSize);
    mouseY.set(-gradientSize);
  }, [gradientSize, mouseX, mouseY]);

  useEffect(() => {
    reset();
  }, [reset]);

  const handleMouseMove = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      mouseX.set(e.clientX - rect.left);
      mouseY.set(e.clientY - rect.top);
    },
    [mouseX, mouseY],
  );

  const borderBg = useMotionTemplate`radial-gradient(${gradientSize}px circle at ${mouseX}px ${mouseY}px, ${gradientFrom}, ${gradientTo}, transparent 80%)`;
  const spotBg = useMotionTemplate`radial-gradient(${gradientSize}px circle at ${mouseX}px ${mouseY}px, ${gradientColor}, transparent 75%)`;

  return (
    <div
      data-testid={testId}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={reset}
      className={cn(
        'group relative overflow-hidden rounded-[22px] p-px transition-transform duration-200',
        onClick && 'cursor-pointer',
        className,
      )}
    >
      {/* Dynamic cursor-tracked border highlight */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: borderBg }}
      />

      {/* Base hairline border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] border border-[#14171F]/10 dark:border-white/10"
      />

      {/* Inner surface */}
      <div className="relative h-full w-full overflow-hidden rounded-[21px] bg-white/95 dark:bg-[#141822]/95">
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: spotBg, opacity: gradientOpacity }}
        />
        <div className="relative z-10 h-full">{children}</div>
      </div>
    </div>
  );
}
