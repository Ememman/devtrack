'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface HoverTooltipProps {
  label: ReactNode;
  children: ReactNode;
  side?: 'top' | 'right';
  className?: string;
}

export function HoverTooltip({
  label,
  children,
  side = 'top',
  className,
}: HoverTooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className={cn('relative inline-flex', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}

      <AnimatePresence>
        {visible ? (
          <motion.div
            role="tooltip"
            initial={
              side === 'top'
                ? { opacity: 0, y: 6, scale: 0.92 }
                : { opacity: 0, x: -6, scale: 0.92 }
            }
            animate={
              side === 'top'
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 1, x: 0, scale: 1 }
            }
            exit={
              side === 'top'
                ? { opacity: 0, y: 4, scale: 0.94 }
                : { opacity: 0, x: -4, scale: 0.94 }
            }
            transition={{ type: 'spring', stiffness: 460, damping: 28 }}
            className={cn(
              'pointer-events-none absolute z-50 whitespace-nowrap rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background shadow-xl',
              side === 'top'
                ? 'bottom-full left-1/2 mb-2 -translate-x-1/2'
                : 'top-1/2 left-full ml-2.5 -translate-y-1/2',
            )}
          >
            <span className="relative z-10">{label}</span>
            {/* Diamond pointer matching Image 1 */}
            <span
              aria-hidden="true"
              className={cn(
                'absolute h-2.5 w-2.5 rotate-45 rounded-[2px] bg-foreground',
                side === 'top'
                  ? '-bottom-1 left-1/2 -translate-x-1/2'
                  : 'top-1/2 -left-1 -translate-y-1/2',
              )}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
