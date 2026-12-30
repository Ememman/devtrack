'use client';

import { Check, ChevronDown } from '@gravity-ui/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { LocaleFlag } from '@/components/shared/locale-flag';
import { LOCALE_METADATA, SUPPORTED_LOCALES, type Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';

export function LanguageSwitcher({
  className,
  align = 'right',
}: {
  className?: string;
  align?: 'left' | 'right';
}) {
  const { locale, setLocale, t } = useI18n();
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

  const currentMeta = LOCALE_METADATA[locale];

  const handleSelect = (next: Locale) => {
    setLocale(next);
    setOpen(false);
    const meta = LOCALE_METADATA[next];
    toast.info(
      t('language.toastTitle', { language: meta.nativeName }),
      t('language.toastDesc'),
      2200,
    );
  };

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('language.switcherAria')}
        aria-expanded={open}
        className={cn(
          'dt-btn dt-btn-outline flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-elevated/60 px-2 text-xs font-medium text-foreground hover:bg-elevated sm:gap-2 sm:px-2.5',
          open && 'border-primary/70 ring-2 ring-primary/15',
        )}
      >
        <LocaleFlag locale={locale} />
        <span className="hidden sm:inline">{currentMeta.shortLabel}</span>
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
            className={cn(
              'absolute z-50 mt-2 max-h-80 w-56 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-xl',
              align === 'left' ? 'left-0' : 'right-0',
            )}
          >
            {SUPPORTED_LOCALES.map((code) => {
              const meta = LOCALE_METADATA[code];
              const active = locale === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelect(code)}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                    active
                      ? 'bg-primary/14 text-primary'
                      : 'text-foreground hover:bg-elevated',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <LocaleFlag locale={code} />
                    <span className="flex flex-col text-left">
                      <span>{meta.nativeName}</span>
                      {meta.nativeName !== meta.name ? (
                        <span className="text-[10px] font-normal text-muted-foreground">
                          {meta.name}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  {active ? <Check className="h-3.5 w-3.5 shrink-0 text-primary" /> : null}
                </button>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
