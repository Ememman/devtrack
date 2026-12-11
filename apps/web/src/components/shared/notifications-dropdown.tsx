'use client';

import { Bell, CheckDouble } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Info,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

const LEVEL_META: Record<
  NotificationRecord['level'],
  {
    label: string;
    icon: typeof Info;
    badge: string;
    iconBg: string;
  }
> = {
  success: {
    label: 'Success',
    icon: CheckCircle2,
    badge: 'border-[color:var(--success)]/30 bg-[color:var(--success)]/12 text-[color:var(--success)]',
    iconBg: 'bg-[color:var(--success)]/15 text-[color:var(--success)]',
  },
  warning: {
    label: 'Warning',
    icon: AlertTriangle,
    badge: 'border-[color:var(--warning)]/30 bg-[color:var(--warning)]/12 text-[color:var(--warning)]',
    iconBg: 'bg-[color:var(--warning)]/15 text-[color:var(--warning)]',
  },
  error: {
    label: 'Alert',
    icon: XCircle,
    badge: 'border-[color:var(--danger)]/30 bg-[color:var(--danger)]/12 text-[color:var(--danger)]',
    iconBg: 'bg-[color:var(--danger)]/15 text-[color:var(--danger)]',
  },
  info: {
    label: 'Update',
    icon: Info,
    badge: 'border-primary/30 bg-primary/12 text-primary',
    iconBg: 'bg-primary/15 text-primary',
  },
};

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function NotificationsDropdown() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [selected, setSelected] = useState<NotificationRecord | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => devtrackService.listNotifications(),
    refetchInterval: 45_000,
    enabled: Boolean(user),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => devtrackService.markNotificationRead(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => devtrackService.markAllNotificationsRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('All caught up', 'Marked all notifications as read.');
    },
    onError: () => {
      toast.error('Failed to update', 'Could not mark notifications as read.');
    },
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selected) {
          setSelected(null);
        } else {
          setOpen(false);
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, selected]);

  const items = useMemo(() => {
    const raw = (data?.items ?? []) as NotificationRecord[];
    const seen = new Set<string>();
    return raw.filter((item) => {
      const key = `${item.title}::${item.message}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data?.items]);
  const unread = useMemo(() => items.filter((n) => !n.read).length, [items]);

  const filteredItems = useMemo(
    () => (filter === 'unread' ? items.filter((n) => !n.read) : items),
    [filter, items],
  );

  const handleSelectItem = (item: NotificationRecord) => {
    setSelected({ ...item, read: true });
    if (!item.read) {
      markRead.mutate(item.id);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSelected(null);
          setOpen(true);
        }}
        aria-label="Open notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          'relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/60 text-muted-foreground transition-all hover:border-primary/50 hover:bg-elevated hover:text-foreground',
          open && 'border-primary/70 text-primary ring-2 ring-primary/15',
        )}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground shadow-sm">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {mounted
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Notifications"
                  className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6"
                >
                  {/* Backdrop overlay */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onClick={() => {
                      setSelected(null);
                      setOpen(false);
                    }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                  />

                  {/* Popup Modal */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 14 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 10 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="relative z-10 flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
                  >
                    {/* Top Obsidian Ember accent */}
                    <div
                      aria-hidden="true"
                      className="h-1 w-full bg-gradient-to-r from-primary/40 via-primary to-primary/40"
                    />

                    {/* Header */}
                    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
                      <div className="flex items-center gap-2.5">
                        {selected ? (
                          <button
                            type="button"
                            onClick={() => setSelected(null)}
                            aria-label="Back to notifications"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/60 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                          >
                            <ArrowLeft className="h-4 w-4" />
                          </button>
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                            <Bell className="h-4 w-4" />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-sm font-semibold text-foreground">
                              {selected ? 'Notification Details' : 'Notifications'}
                            </h2>
                            {!selected && unread > 0 ? (
                              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
                                {unread} unread
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {selected
                              ? formatRelativeTime(selected.createdAt)
                              : 'GitHub syncs, focus milestones & system updates'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!selected && unread > 0 ? (
                          <button
                            type="button"
                            disabled={markAllRead.isPending}
                            onClick={() => markAllRead.mutate()}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-elevated/60 px-2.5 text-[11px] font-medium text-primary transition-colors hover:border-primary/50 hover:bg-elevated disabled:opacity-50"
                          >
                            <CheckDouble className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Mark all read</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(null);
                            setOpen(false);
                          }}
                          aria-label="Close notifications"
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Filter tabs (list view only) */}
                    {!selected ? (
                      <div className="flex items-center gap-1.5 border-b border-border/70 bg-elevated/30 px-4 py-2 sm:px-5">
                        {(['all', 'unread'] as const).map((tab) => {
                          const active = filter === tab;
                          return (
                            <button
                              key={tab}
                              type="button"
                              onClick={() => setFilter(tab)}
                              className={cn(
                                'cursor-pointer rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors',
                                active
                                  ? 'bg-primary text-primary-foreground shadow-sm'
                                  : 'text-muted-foreground hover:bg-elevated hover:text-foreground',
                              )}
                            >
                              {tab === 'all' ? `All (${items.length})` : `Unread (${unread})`}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}

                    {/* Body */}
                    <div className="flex-1 overflow-y-auto">
                      <AnimatePresence mode="wait">
                        {selected ? (
                          <motion.div
                            key="detail"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.16 }}
                            className="space-y-4 p-5"
                          >
                            {(() => {
                              const meta = LEVEL_META[selected.level] ?? LEVEL_META.info;
                              const Icon = meta.icon;
                              return (
                                <>
                                  <div className="flex items-start gap-3">
                                    <div
                                      className={cn(
                                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                                        meta.iconBg,
                                      )}
                                    >
                                      <Icon className="h-5 w-5" />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <span
                                        className={cn(
                                          'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                                          meta.badge,
                                        )}
                                      >
                                        {meta.label}
                                      </span>
                                      <h3 className="text-base font-semibold leading-snug text-foreground">
                                        {selected.title}
                                      </h3>
                                    </div>
                                  </div>

                                  <div className="rounded-xl border border-border bg-elevated/40 p-4 text-sm leading-relaxed text-foreground/90">
                                    {selected.message}
                                  </div>

                                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5 font-mono">
                                      <Clock className="h-3.5 w-3.5" />
                                      {new Date(selected.createdAt).toLocaleString()}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[color:var(--success)]">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Read
                                    </span>
                                  </div>
                                </>
                              );
                            })()}
                          </motion.div>
                        ) : (
                          <motion.div
                            key="list"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.14 }}
                            className="divide-y divide-border/70"
                          >
                            {filteredItems.length === 0 ? (
                              <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-elevated text-muted-foreground">
                                  <Sparkles className="h-5 w-5 text-primary" />
                                </div>
                                <p className="text-sm font-medium text-foreground">
                                  {filter === 'unread'
                                    ? 'No unread notifications'
                                    : 'No notifications yet'}
                                </p>
                                <p className="max-w-xs text-xs text-muted-foreground">
                                  {filter === 'unread'
                                    ? 'You are all caught up with your developer activity.'
                                    : 'Sync GitHub or complete a focus session to see live updates here.'}
                                </p>
                              </div>
                            ) : (
                              filteredItems.map((n) => {
                                const meta = LEVEL_META[n.level] ?? LEVEL_META.info;
                                const Icon = meta.icon;
                                return (
                                  <button
                                    key={n.id}
                                    type="button"
                                    onClick={() => handleSelectItem(n)}
                                    className={cn(
                                      'flex w-full cursor-pointer items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-elevated/70 sm:px-5',
                                      !n.read && 'bg-primary/[0.06]',
                                    )}
                                  >
                                    <div
                                      className={cn(
                                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                                        meta.iconBg,
                                      )}
                                    >
                                      <Icon className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="truncate text-xs font-semibold text-foreground">
                                          {n.title}
                                        </span>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                          <span className="font-mono text-[10px] text-muted-foreground">
                                            {formatRelativeTime(n.createdAt)}
                                          </span>
                                          {!n.read ? (
                                            <span className="h-2 w-2 rounded-full bg-primary" />
                                          ) : null}
                                        </div>
                                      </div>
                                      <p className="line-clamp-2 text-xs text-muted-foreground">
                                        {n.message}
                                      </p>
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                </div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
