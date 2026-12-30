'use client';

import { Check, ChevronDown, Display, Moon, Sun } from '@gravity-ui/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useTheme, type ThemePreference } from '@/providers/theme-provider';
import { useToast } from '@/providers/toast-provider';

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  labelKey: string;
  icon: typeof Display;
}> = [
  { value: 'system', labelKey: 'theme.system', icon: Display },
  { value: 'dark', labelKey: 'theme.dark', icon: Moon },
  { value: 'light', labelKey: 'theme.light', icon: Sun },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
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

  const ActiveIcon =
    theme === 'dark' ? Moon : theme === 'light' ? Sun : Display;
  const activeLabel = t(`theme.${theme}`);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('theme.switcherAria')}
        aria-expanded={open}
        className={cn(
          'dt-btn dt-btn-outline flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-border bg-elevated/60 px-2 text-xs font-medium text-foreground hover:bg-elevated sm:gap-1.5 sm:px-2.5',
          open && 'border-primary/70 ring-2 ring-primary/15',
        )}
      >
        <ActiveIcon className="h-3.5 w-3.5 text-primary" />
        <span className="hidden sm:inline">{activeLabel}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.16 }}
          className="text-muted-foreground"
        >
          <ChevronDown className="h-3 w-3" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute right-0 z-50 mt-2 w-36 max-w-[calc(100vw-1.5rem)] rounded-xl border border-border bg-card p-1 shadow-xl"
          >
            {THEME_OPTIONS.map(({ value, labelKey, icon: Icon }) => {
              const active = theme === value;
              const label = t(labelKey);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setTheme(value);
                    setOpen(false);
                    toast.info(
                      t('theme.toastTitle', { theme: label }),
                      t('theme.toastDesc'),
                      2200,
                    );
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                    active
                      ? 'bg-primary/14 text-primary'
                      : 'text-foreground hover:bg-elevated',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </span>
                  {active ? <Check className="h-3.5 w-3.5 text-primary" /> : null}
                </button>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
