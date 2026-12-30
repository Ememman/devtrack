'use client';

import { Bell, CheckDouble } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  FolderGit2,
  GitBranch,
  GitCommitHorizontal,
  Info,
  RefreshCw,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/hooks/use-auth';
import type { TranslateFn } from '@/i18n/messages';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
  branch?: string;
  commitTitle?: string;
  repository?: string;
}

function InlineCodeText({ text }: { text: string }) {
  const parts = text.split('`');
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 && part ? (
          <code
            key={index}
            className="rounded bg-background/80 px-1 py-px font-mono text-[11px] text-foreground"
          >
            {part}
          </code>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function getNotificationSummary(n: NotificationRecord): string {
  if (n.commitTitle) {
    const context = [n.repository, n.branch].filter(Boolean).join(' · ');
    return context ? `${n.commitTitle} — ${context}` : n.commitTitle;
  }
  return n.message.replace(/`/g, '');
}

function CommitMetaDetails({
  branch,
  commitTitle,
  repository,
}: {
  branch?: string;
  commitTitle?: string;
  repository?: string;
}) {
  const { t } = useI18n();
  if (!branch && !commitTitle && !repository) return null;
  return (
    <div className="divide-y divide-border/70 rounded-xl border border-border bg-elevated/40 text-xs">
      {repository ? (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground">
            <FolderGit2 className="h-3.5 w-3.5 text-primary" />
            {t('notifications.repository')}
          </span>
          <span className="truncate font-mono font-medium text-foreground">
            {repository}
          </span>
        </div>
      ) : null}
      {branch ? (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground">
            <GitBranch className="h-3.5 w-3.5 text-primary" />
            {t('notifications.branch')}
          </span>
          <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
            {branch}
          </span>
        </div>
      ) : null}
      {commitTitle ? (
        <div className="space-y-1 px-3.5 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <GitCommitHorizontal className="h-3.5 w-3.5 text-primary" />
            {t('notifications.latestCommit')}
          </span>
          <p className="break-words rounded-lg bg-primary/10 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-foreground">
            {commitTitle}
          </p>
        </div>
      ) : null}
    </div>
  );
}

const LEVEL_META: Record<
  NotificationRecord['level'],
  {
    labelKey: string;
    icon: typeof Info;
    badge: string;
    iconBg: string;
  }
> = {
  success: {
    labelKey: 'notifications.levelSuccess',
    icon: CheckCircle2,
    badge: 'border-success/30 bg-success/12 text-success',
    iconBg: 'bg-success/15 text-success',
  },
  warning: {
    labelKey: 'notifications.levelWarning',
    icon: AlertTriangle,
    badge: 'border-warning/30 bg-warning/12 text-warning',
    iconBg: 'bg-warning/15 text-warning',
  },
  error: {
    labelKey: 'notifications.levelError',
    icon: XCircle,
    badge: 'border-danger/30 bg-danger/12 text-danger',
    iconBg: 'bg-danger/15 text-danger',
  },
  info: {
    labelKey: 'notifications.levelInfo',
    icon: Info,
    badge: 'border-primary/30 bg-primary/12 text-primary',
    iconBg: 'bg-primary/15 text-primary',
  },
};

function formatRelativeTime(iso: string, t: TranslateFn): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return t('notifications.timeJustNow');
  if (diffSec < 3600) return t('notifications.timeMinutesAgo', { count: Math.floor(diffSec / 60) });
  if (diffSec < 86400) return t('notifications.timeHoursAgo', { count: Math.floor(diffSec / 3600) });
  return t('notifications.timeDaysAgo', { count: Math.floor(diffSec / 86400) });
}

type DayGroupKey = 'today' | 'yesterday' | 'earlier';

const DAY_GROUP_LABEL_KEY: Record<DayGroupKey, string> = {
  today: 'notifications.groupToday',
  yesterday: 'notifications.groupYesterday',
  earlier: 'notifications.groupEarlier',
};

function getDayGroupKey(iso: string): DayGroupKey {
  const date = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const ts = date.getTime();
  if (ts >= startOfToday) return 'today';
  if (ts >= startOfYesterday) return 'yesterday';
  return 'earlier';
}

export function NotificationsDropdown() {
  const { user } = useAuth();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread' | 'success' | 'warning' | 'error'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<NotificationRecord | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => devtrackService.listNotifications(),
    refetchInterval: 45_000,
    enabled: Boolean(user),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => devtrackService.markNotificationRead(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const prev = queryClient.getQueryData<typeof data>(['notifications']);
      if (prev) {
        const nextItems = prev.items.map((n) => (n.id === id ? { ...n, read: true } : n));
        queryClient.setQueryData(['notifications'], {
          items: nextItems,
          unreadCount: nextItems.filter((n) => !n.read).length,
        });
      }
      return { prev };
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['notifications'], ctx.prev);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => devtrackService.markAllNotificationsRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const prev = queryClient.getQueryData<typeof data>(['notifications']);
      if (prev) {
        queryClient.setQueryData(['notifications'], {
          items: prev.items.map((n) => ({ ...n, read: true })),
          unreadCount: 0,
        });
      }
      return { prev };
    },
    onSuccess: () => {
      toast.success(t('notifications.allCaughtUpTitle'), t('notifications.allCaughtUpDesc'));
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['notifications'], ctx.prev);
      toast.error(t('notifications.markReadFailedTitle'), t('notifications.markReadFailedDesc'));
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const deleteOne = useMutation({
    mutationFn: (id: string) => devtrackService.deleteNotification(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const prev = queryClient.getQueryData<typeof data>(['notifications']);
      if (prev) {
        const nextItems = prev.items.filter((n) => n.id !== id);
        queryClient.setQueryData(['notifications'], {
          items: nextItems,
          unreadCount: nextItems.filter((n) => !n.read).length,
        });
      }
      if (selected?.id === id) setSelected(null);
      return { prev };
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['notifications'], ctx.prev);
      toast.error(t('notifications.deleteFailedTitle'), t('notifications.deleteFailedDesc'));
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const clearRead = useMutation({
    mutationFn: () => devtrackService.clearReadNotifications(),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.info(
        t('notifications.clearedReadTitle'),
        t('notifications.clearedReadDesc', { count: res.cleared }),
      );
    },
    onError: () => {
      toast.error(t('notifications.clearFailedTitle'), t('notifications.clearFailedDesc'));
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
  const readCount = useMemo(() => items.filter((n) => n.read).length, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((n) => {
      if (filter === 'unread' && n.read) return false;
      if (
        (filter === 'success' || filter === 'warning' || filter === 'error') &&
        n.level !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q) ||
        (n.branch ?? '').toLowerCase().includes(q) ||
        (n.repository ?? '').toLowerCase().includes(q) ||
        (n.commitTitle ?? '').toLowerCase().includes(q)
      );
    });
  }, [filter, items, searchQuery]);

  const groupedItems = useMemo(() => {
    const buckets: Record<DayGroupKey, NotificationRecord[]> = {
      today: [],
      yesterday: [],
      earlier: [],
    };
    for (const item of filteredItems) {
      buckets[getDayGroupKey(item.createdAt)].push(item);
    }
    return (['today', 'yesterday', 'earlier'] as const)
      .map((key) => ({ key, labelKey: DAY_GROUP_LABEL_KEY[key], rows: buckets[key] }))
      .filter((g) => g.rows.length > 0);
  }, [filteredItems]);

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
        aria-label={t('notifications.openAria')}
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
                  aria-label={t('notifications.title')}
                  className="fixed inset-0 z-[80] flex items-end justify-center p-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-6"
                >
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

                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 14 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 10 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="relative z-10 flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:max-h-[85dvh]"
                  >
                    <div
                      aria-hidden="true"
                      className="h-1 w-full bg-linear-to-r from-primary/40 via-primary to-primary/40"
                    />

                    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
                      <div className="flex items-center gap-2.5">
                        {selected ? (
                          <button
                            type="button"
                            onClick={() => setSelected(null)}
                            aria-label={t('notifications.backAria')}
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
                              {selected ? t('notifications.detailsTitle') : t('notifications.title')}
                            </h2>
                            {!selected && unread > 0 ? (
                              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
                                {t('notifications.unreadBadge', { count: unread })}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {selected
                              ? formatRelativeTime(selected.createdAt, t)
                              : t('notifications.subtitle')}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {!selected ? (
                          <button
                            type="button"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                            aria-label={t('notifications.refreshAria')}
                            title={t('common.refresh')}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/60 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground disabled:opacity-50"
                          >
                            <RefreshCw
                              className={cn(
                                'h-3.5 w-3.5',
                                isFetching && 'animate-spin motion-reduce:animate-none',
                              )}
                            />
                          </button>
                        ) : null}
                        {!selected && unread > 0 ? (
                          <button
                            type="button"
                            disabled={markAllRead.isPending}
                            onClick={() => markAllRead.mutate()}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-elevated/60 px-2.5 text-[11px] font-medium whitespace-nowrap text-primary transition-colors hover:border-primary/50 hover:bg-elevated disabled:opacity-50"
                          >
                            <CheckDouble className="h-3.5 w-3.5 shrink-0" />
                            <span className="hidden sm:inline">{t('notifications.markAllRead')}</span>
                          </button>
                        ) : null}
                        {!selected && readCount > 0 ? (
                          <button
                            type="button"
                            disabled={clearRead.isPending}
                            onClick={() => clearRead.mutate()}
                            title={t('notifications.clearReadTitle')}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-elevated/60 px-2.5 text-[11px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:border-danger/40 hover:text-danger disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0" />
                            <span className="hidden sm:inline">{t('notifications.clearRead')}</span>
                          </button>
                        ) : null}
                        {selected ? (
                          <button
                            type="button"
                            disabled={deleteOne.isPending}
                            onClick={() => deleteOne.mutate(selected.id)}
                            aria-label={t('notifications.deleteAria')}
                            title={t('notifications.deleteAria')}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/60 text-muted-foreground transition-colors hover:border-danger/50 hover:text-danger disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(null);
                            setOpen(false);
                          }}
                          aria-label={t('notifications.closeAria')}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {!selected ? (
                      <div className="space-y-2 border-b border-border/70 bg-elevated/30 px-4 py-2.5 sm:px-5">
                        <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                          {(
                            [
                              { id: 'all', label: t('notifications.filterAll', { count: items.length }) },
                              { id: 'unread', label: t('notifications.filterUnread', { count: unread }) },
                              { id: 'success', label: t('notifications.filterSuccess') },
                              { id: 'warning', label: t('notifications.filterWarnings') },
                              { id: 'error', label: t('notifications.filterAlerts') },
                            ] as const
                          ).map((tab) => {
                            const active = filter === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => setFilter(tab.id)}
                                className={cn(
                                  'shrink-0 cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors sm:py-1',
                                  active
                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                    : 'text-muted-foreground hover:bg-elevated hover:text-foreground',
                                )}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>
                        <div className="relative">
                          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                          <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={t('notifications.searchPlaceholder')}
                            aria-label={t('notifications.searchAria')}
                            className="h-8 w-full rounded-lg border border-border bg-card pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                          />
                        </div>
                      </div>
                    ) : null}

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
                                        {t(meta.labelKey)}
                                      </span>
                                      <h3 className="text-base font-semibold leading-snug text-foreground">
                                        {selected.title}
                                      </h3>
                                    </div>
                                  </div>

                                  <CommitMetaDetails
                                    branch={selected.branch}
                                    commitTitle={selected.commitTitle}
                                    repository={selected.repository}
                                  />

                                  <div className="space-y-1.5 rounded-xl border border-border bg-elevated/40 p-4">
                                    <p className="font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                      {t('notifications.detailsHeading')}
                                    </p>
                                    <p className="text-sm leading-relaxed text-foreground/90">
                                      <InlineCodeText text={selected.message} />
                                    </p>
                                  </div>

                                  <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                                      <Clock className="h-3.5 w-3.5" />
                                      {new Date(selected.createdAt).toLocaleString()}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      {t('notifications.readStatus')}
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
                                  <Bell className="h-5 w-5 text-primary" />
                                </div>
                                <p className="text-sm font-medium text-foreground">
                                  {filter === 'unread'
                                    ? t('notifications.emptyUnreadTitle')
                                    : t('notifications.emptyAllTitle')}
                                </p>
                                <p className="max-w-xs text-xs text-muted-foreground">
                                  {filter === 'unread'
                                    ? t('notifications.emptyUnreadDesc')
                                    : t('notifications.emptyAllDesc')}
                                </p>
                              </div>
                            ) : (
                              groupedItems.map((group) => (
                                <div key={group.key}>
                                  <div className="sticky top-0 z-10 border-b border-border/50 bg-card/95 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-xs sm:px-5">
                                    {t(group.labelKey)}
                                  </div>
                                  <div className="divide-y divide-border/70">
                                    {group.rows.map((n) => {
                                      const meta = LEVEL_META[n.level] ?? LEVEL_META.info;
                                      const Icon = meta.icon;
                                      const summary = getNotificationSummary(n);
                                      return (
                                        <div
                                          key={n.id}
                                          className={cn(
                                            'group relative flex w-full items-center gap-2 px-4 py-3 transition-colors hover:bg-elevated/70 sm:px-5',
                                            !n.read && 'bg-primary/6',
                                          )}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => handleSelectItem(n)}
                                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                                          >
                                            <div
                                              className={cn(
                                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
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
                                                    {formatRelativeTime(n.createdAt, t)}
                                                  </span>
                                                  {!n.read ? (
                                                    <span className="h-2 w-2 rounded-full bg-primary" />
                                                  ) : null}
                                                </div>
                                              </div>
                                              <p className="truncate text-xs text-muted-foreground">
                                                {summary}
                                              </p>
                                            </div>
                                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary" />
                                          </button>
                                          <button
                                            type="button"
                                            aria-label={t('notifications.deleteItemAria', { title: n.title })}
                                            title={t('common.delete')}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              deleteOne.mutate(n.id);
                                            }}
                                            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-elevated hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))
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
