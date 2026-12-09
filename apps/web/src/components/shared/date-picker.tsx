'use client';

import { Calendar, ChevronLeft, ChevronRight, Xmark } from '@gravity-ui/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatReadable(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return `${MONTH_NAMES[m - 1].slice(0, 3)} ${d}, ${y}`;
}

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'Filter by date',
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialDate = value ? new Date(`${value}T00:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const todayKey = toDateKey(new Date());

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ key: string; day: number; inCurrentMonth: boolean }> = [];

    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, daysInPrevMonth - i);
      cells.push({ key: toDateKey(d), day: d.getDate(), inCurrentMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      cells.push({ key: toDateKey(dt), day: d, inCurrentMonth: true });
    }
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const dt = new Date(viewYear, viewMonth + 1, d);
      cells.push({ key: toDateKey(dt), day: d, inCurrentMonth: false });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectPreset = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    onChange(toDateKey(d));
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <div
        className={cn(
          'flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-medium shadow-2xs transition-all hover:border-primary/50',
          open && 'border-primary/70 ring-2 ring-primary/15',
        )}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 cursor-pointer items-center gap-2 text-left"
        >
          <Calendar className="h-3.5 w-3.5 text-primary" />
          <span className={value ? 'text-foreground' : 'text-muted-foreground'}>
            {value ? formatReadable(value) : placeholder}
          </span>
        </button>
        {value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear date"
            className="cursor-pointer rounded p-0.5 text-muted-foreground hover:bg-elevated hover:text-foreground"
          >
            <Xmark className="h-3 w-3" />
          </button>
        ) : null}
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute left-0 z-50 mt-2 w-72 rounded-2xl border border-border bg-card p-3.5 shadow-2xl"
          >
            {/* Header */}
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={prevMonth}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-semibold text-foreground">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                aria-label="Next month"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Weekdays */}
            <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {WEEKDAYS.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((cell) => {
                const isSelected = cell.key === value;
                const isToday = cell.key === todayKey;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => {
                      onChange(cell.key);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-xs font-medium transition-all',
                      !cell.inCurrentMonth && 'text-muted-foreground/40',
                      cell.inCurrentMonth &&
                        !isSelected &&
                        'text-foreground hover:bg-elevated',
                      isToday &&
                        !isSelected &&
                        'ring-1 ring-inset ring-primary/60 text-primary',
                      isSelected &&
                        'bg-primary text-primary-foreground shadow-[0_4px_12px_-2px_rgba(255,113,51,0.55)]',
                    )}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Footer presets */}
            <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11px]">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => selectPreset(0)}
                  className="cursor-pointer rounded-md bg-primary/14 px-2 py-1 font-medium text-primary hover:bg-primary/20"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset(-1)}
                  className="cursor-pointer rounded-md bg-elevated px-2 py-1 font-medium text-muted-foreground hover:text-foreground"
                >
                  Yesterday
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
