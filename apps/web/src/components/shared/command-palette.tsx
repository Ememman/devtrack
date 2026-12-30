'use client';

import { Magnifier } from '@gravity-ui/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { COMMAND_PALETTE_TOOLS, NAVIGATION_GROUPS } from '@/constants/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  const allItems = useMemo(
    () => [
      ...NAVIGATION_GROUPS.flatMap((g) =>
        g.items.map((item) => ({
          ...item,
          translatedLabel: t(item.labelKey),
          translatedGroup: t(g.titleKey),
        })),
      ),
      ...COMMAND_PALETTE_TOOLS.map((item) => ({
        ...item,
        translatedLabel: t(item.labelKey),
        translatedGroup: t(item.groupTitleKey),
      })),
    ],
    [t],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (i) =>
        i.translatedLabel.toLowerCase().includes(q) ||
        i.label.toLowerCase().includes(q) ||
        i.translatedGroup.toLowerCase().includes(q),
    );
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setSelectedIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setSelectedIndex(Math.max(0, filtered.length - 1));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        router.push(filtered[selectedIndex].href);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIndex, router, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-4 sm:px-4 sm:pt-[14vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('commandPalette.ariaLabel')}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Magnifier className="h-4 w-4 text-primary" aria-hidden="true" />
              <input
                autoFocus
                role="combobox"
                aria-expanded="true"
                aria-controls="command-palette-listbox"
                aria-activedescendant={
                  filtered[selectedIndex] ? `cmd-opt-${selectedIndex}` : undefined
                }
                aria-label={t('chrome.commandPalette.searchAria')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('commandPalette.placeholder')}
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <kbd className="rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                ESC
              </kbd>
            </div>

            <div
              id="command-palette-listbox"
              role="listbox"
              aria-label={t('chrome.commandPalette.listAria')}
              className="max-h-[min(58dvh,22rem)] overflow-y-auto p-2"
            >
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  {t('commandPalette.noMatches')}
                </p>
              ) : (
                filtered.map((item, idx) => (
                  <button
                    key={item.href}
                    id={`cmd-opt-${idx}`}
                    role="option"
                    aria-selected={idx === selectedIndex}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => {
                      router.push(item.href);
                      onClose();
                    }}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition-colors',
                      idx === selectedIndex
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-foreground hover:bg-elevated',
                    )}
                  >
                    <span className="font-medium">{item.translatedLabel}</span>
                    <span
                      className={cn(
                        'text-[10px] uppercase tracking-wider',
                        idx === selectedIndex
                          ? 'text-primary-foreground/80'
                          : 'text-muted-foreground',
                      )}
                    >
                      {item.translatedGroup}
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
