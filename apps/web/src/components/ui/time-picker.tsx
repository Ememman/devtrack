'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface TimePickerProps {
  /** 24-hour "HH:mm" string (e.g. "09:00", "17:30") */
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

const HOURS_12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTES_STEP = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

function parse24h(val: string): { hour12: string; minute: string; period: 'am' | 'pm' } {
  const [rawH, rawM] = (val || '09:00').split(':');
  const h24 = Math.max(0, Math.min(23, Number(rawH) || 0));
  const m = Math.max(0, Math.min(59, Number(rawM) || 0));
  const period: 'am' | 'pm' = h24 >= 12 ? 'pm' : 'am';
  const h12Num = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hour12: String(h12Num).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
    period,
  };
}

function to24h(hour12: string, minute: string, period: 'am' | 'pm'): string {
  let h = Number(hour12) || 12;
  if (period === 'am') {
    h = h === 12 ? 0 : h;
  } else {
    h = h === 12 ? 12 : h + 12;
  }
  return `${String(h).padStart(2, '0')}:${minute.padStart(2, '0')}`;
}

export function TimePicker({
  value,
  onChange,
  className,
  disabled = false,
  ariaLabel = 'Select time',
}: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });

  const { hour12, minute, period } = parse24h(value);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const popoverHeight = 256;
    const popoverWidth = 228;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < popoverHeight && rect.top > popoverHeight;
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - popoverWidth - 8),
    );
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const minuteOptions = MINUTES_STEP.includes(minute)
    ? MINUTES_STEP
    : [...MINUTES_STEP, minute].sort();

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-8 min-w-[110px] cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 font-mono text-xs text-foreground shadow-2xs transition-all hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50',
          open && 'border-primary/70 ring-2 ring-primary/15',
          className,
        )}
      >
        <span>
          {hour12}:{minute} {period}
        </span>
        <Clock className="h-3.5 w-3.5 shrink-0 text-primary/80" />
      </button>

      {mounted
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.div
                  ref={popoverRef}
                  role="dialog"
                  aria-label={ariaLabel}
                  initial={{ opacity: 0, y: coords.openUp ? 6 : -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: coords.openUp ? 6 : -6, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  style={{
                    position: 'fixed',
                    top: coords.top,
                    left: coords.left,
                    transform: coords.openUp ? 'translateY(-100%)' : undefined,
                  }}
                  className="z-[120] w-[228px] overflow-hidden rounded-2xl border border-border bg-card/98 p-2.5 shadow-2xl backdrop-blur-xl"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-border/70 pb-1.5 px-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Select Time
                    </span>
                    <span className="font-mono text-xs font-semibold text-primary">
                      {hour12}:{minute} {period.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {/* Hours */}
                    <div className="space-y-0.5">
                      <p className="px-1 text-center text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Hr
                      </p>
                      <div className="max-h-44 space-y-0.5 overflow-y-auto pr-0.5">
                        {HOURS_12.map((h) => {
                          const active = h === hour12;
                          return (
                            <button
                              key={h}
                              type="button"
                              onClick={() => onChange(to24h(h, minute, period))}
                              className={cn(
                                'w-full cursor-pointer rounded-lg py-1.5 font-mono text-xs font-medium transition-colors',
                                active
                                  ? 'bg-primary text-primary-foreground shadow-xs'
                                  : 'text-foreground hover:bg-elevated',
                              )}
                            >
                              {h}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Minutes */}
                    <div className="space-y-0.5">
                      <p className="px-1 text-center text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Min
                      </p>
                      <div className="max-h-44 space-y-0.5 overflow-y-auto pr-0.5">
                        {minuteOptions.map((m) => {
                          const active = m === minute;
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => onChange(to24h(hour12, m, period))}
                              className={cn(
                                'w-full cursor-pointer rounded-lg py-1.5 font-mono text-xs font-medium transition-colors',
                                active
                                  ? 'bg-primary text-primary-foreground shadow-xs'
                                  : 'text-foreground hover:bg-elevated',
                              )}
                            >
                              {m}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* AM / PM */}
                    <div className="space-y-0.5">
                      <p className="px-1 text-center text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                        AM/PM
                      </p>
                      <div className="space-y-1">
                        {(['am', 'pm'] as const).map((p) => {
                          const active = p === period;
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => {
                                onChange(to24h(hour12, minute, p));
                                setOpen(false);
                              }}
                              className={cn(
                                'w-full cursor-pointer rounded-lg py-2 font-mono text-xs font-semibold uppercase transition-colors',
                                active
                                  ? 'bg-primary text-primary-foreground shadow-xs'
                                  : 'border border-border/60 bg-elevated/40 text-foreground hover:bg-elevated',
                              )}
                            >
                              {p}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
