'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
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

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    icon: typeof CheckCircle2;
    accentBar: string;
    iconWrap: string;
    progressBar: string;
    border: string;
    ambientGlow: string;
    actionBtn: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    accentBar: 'bg-gradient-to-b from-[color:var(--success)] to-[color:var(--success)]/50',
    iconWrap:
      'bg-[color:var(--success)]/15 text-[color:var(--success)] ring-1 ring-[color:var(--success)]/25',
    progressBar: 'bg-gradient-to-r from-[color:var(--success)]/70 to-[color:var(--success)]',
    border: 'border-[color:var(--success)]/35',
    ambientGlow: 'from-[color:var(--success)]/12 via-transparent to-transparent',
    actionBtn:
      'border-[color:var(--success)]/35 bg-[color:var(--success)]/12 text-[color:var(--success)] hover:bg-[color:var(--success)]/20',
  },
  error: {
    icon: XCircle,
    accentBar: 'bg-gradient-to-b from-[color:var(--danger)] to-[color:var(--danger)]/50',
    iconWrap:
      'bg-[color:var(--danger)]/15 text-[color:var(--danger)] ring-1 ring-[color:var(--danger)]/25',
    progressBar: 'bg-gradient-to-r from-[color:var(--danger)]/70 to-[color:var(--danger)]',
    border: 'border-[color:var(--danger)]/40',
    ambientGlow: 'from-[color:var(--danger)]/14 via-transparent to-transparent',
    actionBtn:
      'border-[color:var(--danger)]/35 bg-[color:var(--danger)]/12 text-[color:var(--danger)] hover:bg-[color:var(--danger)]/20',
  },
  warning: {
    icon: AlertTriangle,
    accentBar: 'bg-gradient-to-b from-[color:var(--warning)] to-[color:var(--warning)]/50',
    iconWrap:
      'bg-[color:var(--warning)]/15 text-[color:var(--warning)] ring-1 ring-[color:var(--warning)]/25',
    progressBar: 'bg-gradient-to-r from-[color:var(--warning)]/70 to-[color:var(--warning)]',
    border: 'border-[color:var(--warning)]/40',
    ambientGlow: 'from-[color:var(--warning)]/14 via-transparent to-transparent',
    actionBtn:
      'border-[color:var(--warning)]/35 bg-[color:var(--warning)]/12 text-[color:var(--warning)] hover:bg-[color:var(--warning)]/20',
  },
  info: {
    icon: Info,
    accentBar: 'bg-gradient-to-b from-primary to-primary/50',
    iconWrap: 'bg-primary/15 text-primary ring-1 ring-primary/25',
    progressBar: 'bg-gradient-to-r from-primary/70 to-primary',
    border: 'border-primary/35',
    ambientGlow: 'from-primary/14 via-transparent to-transparent',
    actionBtn:
      'border-primary/35 bg-primary/12 text-primary hover:bg-primary/20',
  },
};

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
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

  const style = VARIANT_STYLES[item.variant];
  const Icon = style.icon;
  const progress =
    item.duration > 0 ? Math.max(0, Math.min(100, (remaining / item.duration) * 100)) : 0;

  return (
    <motion.div
      layout
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0.08, right: 0.55 }}
      onDragEnd={(_e, info) => {
        if (info.offset.x > 75 || info.velocity.x > 300) {
          onDismiss(item.id);
        }
      }}
      initial={{ opacity: 0, y: -14, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 48, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 440, damping: 30 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role={item.variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto relative flex w-full cursor-grab overflow-hidden rounded-2xl border bg-card/95 p-3.5 shadow-[0_14px_38px_-10px_rgba(0,0,0,0.45)] backdrop-blur-xl active:cursor-grabbing sm:w-[376px]',
        style.border,
      )}
    >
      {/* Subtle ambient radial tint */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-80',
          style.ambientGlow,
        )}
      />

      {/* Left vertical status accent */}
      <span
        aria-hidden="true"
        className={cn('absolute inset-y-0 left-0 w-1', style.accentBar)}
      />

      <div className="relative z-10 flex w-full items-start gap-3 pl-1.5">
        <div
          className={cn(
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
            style.iconWrap,
          )}
        >
          <Icon className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-xs font-semibold leading-snug text-foreground">
              {item.title}
            </p>
            {item.count > 1 ? (
              <span className="shrink-0 rounded-full border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                ×{item.count}
              </span>
            ) : null}
            {paused && item.duration > 0 ? (
              <span className="shrink-0 rounded-full bg-elevated/90 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                Paused
              </span>
            ) : null}
          </div>

          {item.description ? (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          ) : null}

          {item.action ? (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  item.action?.onClick();
                  onDismiss(item.id);
                }}
                className={cn(
                  'inline-flex cursor-pointer items-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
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
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {item.duration > 0 ? (
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-border/35">
          <div
            className={cn(
              'h-full transition-[width] duration-75 ease-linear',
              style.progressBar,
            )}
            style={{ width: `${progress}%` }}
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
              className="pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col items-end gap-2.5 sm:inset-x-auto sm:top-4 sm:right-4"
            >
              {toasts.length >= 2 ? (
                <button
                  type="button"
                  onClick={dismissAll}
                  className="pointer-events-auto cursor-pointer rounded-full border border-border bg-card/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shadow-md backdrop-blur-md transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  Clear all ({toasts.length})
                </button>
              ) : null}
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
