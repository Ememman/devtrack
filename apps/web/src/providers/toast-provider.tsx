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
  }
> = {
  success: {
    icon: CheckCircle2,
    accentBar: 'bg-[color:var(--success)]',
    iconWrap: 'bg-[color:var(--success)]/15 text-[color:var(--success)]',
    progressBar: 'bg-[color:var(--success)]',
    border: 'border-[color:var(--success)]/30',
  },
  error: {
    icon: XCircle,
    accentBar: 'bg-[color:var(--danger)]',
    iconWrap: 'bg-[color:var(--danger)]/15 text-[color:var(--danger)]',
    progressBar: 'bg-[color:var(--danger)]',
    border: 'border-[color:var(--danger)]/35',
  },
  warning: {
    icon: AlertTriangle,
    accentBar: 'bg-[color:var(--warning)]',
    iconWrap: 'bg-[color:var(--warning)]/15 text-[color:var(--warning)]',
    progressBar: 'bg-[color:var(--warning)]',
    border: 'border-[color:var(--warning)]/35',
  },
  info: {
    icon: Info,
    accentBar: 'bg-primary',
    iconWrap: 'bg-primary/15 text-primary',
    progressBar: 'bg-primary',
    border: 'border-primary/30',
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
      initial={{ opacity: 0, y: -16, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 36, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role={item.variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto relative flex w-full overflow-hidden rounded-xl border bg-card/95 p-3.5 shadow-2xl backdrop-blur-md sm:w-[360px]',
        style.border,
      )}
    >
      {/* Left accent stripe */}
      <span
        aria-hidden="true"
        className={cn('absolute inset-y-0 left-0 w-1', style.accentBar)}
      />

      <div className="flex w-full items-start gap-3 pl-1.5">
        <div
          className={cn(
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            style.iconWrap,
          )}
        >
          <Icon className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-xs font-semibold leading-snug text-foreground">
            {item.title}
          </p>
          {item.description ? (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          ) : null}
          {item.action ? (
            <button
              type="button"
              onClick={() => {
                item.action?.onClick();
                onDismiss(item.id);
              }}
              className="mt-1.5 inline-flex cursor-pointer items-center text-[11px] font-semibold text-primary hover:underline"
            >
              {item.action.label}
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => onDismiss(item.id)}
          aria-label="Dismiss notification"
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Auto-dismiss progress bar (pauses on hover) */}
      {item.duration > 0 ? (
        <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-border/40">
          <div
            className={cn('h-full transition-[width] duration-75 ease-linear', style.progressBar)}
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

    const next: ToastItem = {
      id,
      title: input.title,
      description: input.description,
      variant: input.variant ?? 'info',
      duration: input.duration ?? 4200,
      action: input.action,
      createdAt: Date.now(),
    };

    setToasts((prev) => [next, ...prev].slice(0, MAX_TOASTS));
    return id;
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toast: pushToast,
      success: (title, description, duration) =>
        pushToast({ title, description, variant: 'success', duration }),
      error: (title, description, duration) =>
        pushToast({ title, description, variant: 'error', duration: duration ?? 5500 }),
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
              aria-live="polite"
              aria-label="Toast notifications"
              className="pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col items-end gap-2.5 sm:inset-x-auto sm:top-4 sm:right-4"
            >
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
