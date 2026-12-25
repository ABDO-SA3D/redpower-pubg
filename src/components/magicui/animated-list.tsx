import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/cn';

interface AnimatedListProps {
  children: ReactNode[];
  className?: string;
  staggerSec?: number;
}

/**
 * Magic UI AnimatedList primitive — smooth staggered RTL entrance
 * for live activity feeds, notifications, and agent handoff streams.
 */
export function AnimatedList({
  children,
  className,
  staggerSec = 0.04,
}: AnimatedListProps) {
  return (
    <div className={cn('space-y-2.5', className)}>
      {children.map((child, idx) => (
        <motion.div
          key={idx}
          initial={{ opacity: 0, y: 8, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 0.22,
            delay: Math.min(idx * staggerSec, 0.35),
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
