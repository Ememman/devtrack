'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  X,
  XCircle,
} from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastItem extends Required<Pick<ToastInput, 'title' | 'variant' | 'duration'>> {
  id: string;
  description?: string;
  action?: ToastInput['action'];
  createdAt: number;
  count: number;
}

interface ToastContextValue {
  toast: (input: ToastInput) => string;
  success: (title: string, description?: string, duration?: number) => string;
  error: (title: string, description?: string, duration?: number) => string;
  warning: (title: string, description?: string, duration?: number) => string;
  info: (title: string, description?: string, duration?: number) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_TOASTS = 4;

export const TOAST_VARIANT_STYLES: Record<
  ToastVariant,
  {
    icon: typeof CheckCircle2;
    accentText: string;
    progressBar: string;
    countPill: string;
    actionBtn: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    accentText: 'text-[var(--success)]',
    progressBar: 'bg-[var(--success)]',
    countPill: 'bg-[var(--success)]/14 text-[var(--success)]',
    actionBtn:
      'bg-[var(--success)]/12 text-[var(--success)] hover:bg-[var(--success)] hover:text-white',
  },
  error: {
    icon: XCircle,
    accentText: 'text-[var(--danger)]',
    progressBar: 'bg-[var(--danger)]',
    countPill: 'bg-[var(--danger)]/14 text-[var(--danger)]',
    actionBtn:
      'bg-[var(--danger)]/12 text-[var(--danger)] hover:bg-[var(--danger)] hover:text-white',
  },
  warning: {
    icon: AlertTriangle,
    accentText: 'text-amber-700 dark:text-[var(--warning)]',
    progressBar: 'bg-amber-600 dark:bg-[var(--warning)]',
    countPill: 'bg-amber-500/14 text-amber-800 dark:text-[var(--warning)]',
    actionBtn:
      'bg-amber-500/14 text-amber-800 hover:bg-amber-600 hover:text-white dark:text-[var(--warning)] dark:hover:bg-[var(--warning)] dark:hover:text-[#14171F]',
  },
  info: {
    icon: Flame,
    accentText: 'text-primary',
    progressBar: 'bg-primary',
    countPill: 'bg-primary/14 text-primary',
    actionBtn:
      'bg-primary/12 text-primary hover:bg-primary hover:text-white',
  },
};

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [remaining, setRemaining] = useState(item.duration);
  const lastTickRef = useRef<number>(Date.now());

  // Reset countdown if coalesced duplicate bumped count
  useEffect(() => {
    setRemaining(item.duration);
  }, [item.count, item.duration]);

  useEffect(() => {
    if (item.duration <= 0) return;
    if (paused) return;

    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTickRef.current;
      lastTickRef.current = now;

      setRemaining((prev) => {
        const next = prev - elapsed;
        if (next <= 0) {
          window.clearInterval(interval);
          onDismiss(item.id);
          return 0;
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [item.duration, item.id, onDismiss, paused]);

  const style = TOAST_VARIANT_STYLES[item.variant];
  const Icon = style.icon;
  const progressRatio =
    item.duration > 0 ? Math.max(0, Math.min(1, remaining / item.duration)) : 0;
  const isCompact = !item.description && !item.action;

  return (
    <motion.div
      layout
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0.06, right: 0.55 }}
      onDragEnd={(_e, info) => {
        if (info.offset.x > 75 || info.velocity.x > 300) {
          onDismiss(item.id);
        }
      }}
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.96 }}
      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 48, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role={item.variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto relative flex w-full cursor-grab items-center overflow-hidden border border-border bg-card/95 text-foreground backdrop-blur-xl active:cursor-grabbing sm:w-auto sm:min-w-[300px] sm:max-w-[390px]',
        'shadow-[0_12px_30px_-10px_rgba(20,23,31,0.14),0_2px_6px_-2px_rgba(20,23,31,0.06)]',
        'dark:border-white/[0.1] dark:bg-[#1B1F27]/95 dark:shadow-[0_16px_36px_-10px_rgba(0,0,0,0.68)]',
        isCompact ? 'rounded-full px-4 py-2.5' : 'rounded-2xl px-4 py-3',
      )}
    >
      <div className="relative z-10 flex w-full items-center gap-3">
        <Icon className={cn('h-[18px] w-[18px] shrink-0', style.accentText)} />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className={cn('text-[13px] leading-snug font-semibold', style.accentText)}>
              {item.title}
            </p>
            {item.count > 1 ? (
              <span
                className={cn(
                  'shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold',
                  style.countPill,
                )}
              >
                ×{item.count}
              </span>
            ) : null}
          </div>

          {item.description ? (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          ) : null}

          {item.action ? (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  item.action?.onClick();
                  onDismiss(item.id);
                }}
                className={cn(
                  'dt-btn inline-flex cursor-pointer items-center rounded-full px-3 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  style.actionBtn,
                )}
              >
                {item.action.label}
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => onDismiss(item.id)}
          aria-label="Dismiss notification"
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground/80 transition-colors hover:bg-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {item.duration > 0 ? (
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-border/35 dark:bg-white/[0.06]">
          <div
            className={cn(
              'h-full w-full origin-left transition-transform duration-75 ease-linear',
              style.progressBar,
            )}
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>
      ) : null}
    </motion.div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  // Dismiss newest toast on Escape when no modal dialog is open
  useEffect(() => {
    if (toasts.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[role="dialog"]')) return;
      setToasts((prev) => prev.slice(1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toasts.length]);

  const pushToast = useCallback((input: ToastInput) => {
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const variant = input.variant ?? 'info';
    const duration = input.duration ?? 4500;

    setToasts((prev) => {
      // Coalesce identical active toast so repeated clicks bump ×2 instead of spamming
      const existingIdx = prev.findIndex(
        (t) =>
          t.title === input.title &&
          t.description === input.description &&
          t.variant === variant,
      );
      if (existingIdx >= 0) {
        const existing = prev[existingIdx];
        const updated: ToastItem = {
          ...existing,
          count: existing.count + 1,
          duration,
          action: input.action ?? existing.action,
          createdAt: Date.now(),
        };
        const rest = prev.filter((_, idx) => idx !== existingIdx);
        return [updated, ...rest].slice(0, MAX_TOASTS);
      }

      const next: ToastItem = {
        id,
        title: input.title,
        description: input.description,
        variant,
        duration,
        action: input.action,
        createdAt: Date.now(),
        count: 1,
      };
      return [next, ...prev].slice(0, MAX_TOASTS);
    });

    return id;
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toast: pushToast,
      success: (title, description, duration) =>
        pushToast({ title, description, variant: 'success', duration }),
      error: (title, description, duration) =>
        pushToast({ title, description, variant: 'error', duration: duration ?? 6000 }),
      warning: (title, description, duration) =>
        pushToast({ title, description, variant: 'warning', duration }),
      info: (title, description, duration) =>
        pushToast({ title, description, variant: 'info', duration }),
      dismiss,
      dismissAll,
    }),
    [dismiss, dismissAll, pushToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted
        ? createPortal(
            <div
              role="region"
              aria-live="polite"
              aria-label="Toast notifications"
              className="pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:top-4 sm:right-4"
            >
              <AnimatePresence>
                {toasts.length >= 2 ? (
                  <motion.button
                    key="toast-clear-all"
                    type="button"
                    initial={{ opacity: 0, y: -6, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.95 }}
                    transition={{ duration: 0.16 }}
                    onClick={dismissAll}
                    className="dt-btn dt-btn-surface pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium backdrop-blur-xl"
                  >
                    <span>Clear all ({toasts.length})</span>
                  </motion.button>
                ) : null}
              </AnimatePresence>
              <AnimatePresence mode="popLayout">
                {toasts.map((item) => (
                  <ToastCard key={item.id} item={item} onDismiss={dismiss} />
                ))}
              </AnimatePresence>
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
