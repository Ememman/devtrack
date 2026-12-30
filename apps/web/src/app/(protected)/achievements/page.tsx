'use client';

import type { AchievementRecord } from '@devtrack/shared-types';
import { Lock } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Award, Calendar, CheckCircle2, Flame, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { devtrackService } from '@/services/devtrack.service';
import { useI18n } from '@/providers/i18n-provider';

function getProgressPercent(a: AchievementRecord): number {
  if (a.unlocked) return 100;
  if (
    typeof a.currentValue === 'number' &&
    typeof a.targetValue === 'number' &&
    a.targetValue > 0
  ) {
    return Math.max(0, Math.min(100, Math.round((a.currentValue / a.targetValue) * 100)));
  }
  if (!a.progressText) return 0;
  const match = a.progressText.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  const current = Number(match[1]);
  const target = Number(match[2]);
  if (!Number.isFinite(current) || !Number.isFinite(target) || target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
}

export default function AchievementsPage() {
  const { t } = useI18n();
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'github' | 'journey'>('all');

  const { data: achievements, isLoading } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => devtrackService.listAchievements(),
  });

  const stats = useMemo(() => {
    const list = achievements ?? [];
    const total = list.length;
    const unlocked = list.filter((a) => a.unlocked).length;
    const totalMilestonesEarned = list.reduce(
      (sum, a) => sum + (a.unlocked ? (a.timesEarned ?? 1) : 0),
      0,
    );
    const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;
    return {
      total,
      unlocked,
      locked: total - unlocked,
      totalMilestonesEarned,
      pct,
    };
  }, [achievements]);

  const filtered = useMemo(() => {
    const list = achievements ?? [];
    return list.filter((a) => {
      if (statusFilter === 'unlocked' && !a.unlocked) return false;
      if (statusFilter === 'locked' && a.unlocked) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [achievements, statusFilter, categoryFilter]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.achievements.kicker')}
        title={t('pages.achievements.title')}
        badge={
          <Badge variant="outline" className="font-mono text-[11px]">
            {t('common.unlockedCount', { unlocked: stats.unlocked, total: stats.total })}
          </Badge>
        }
        description={t('pages.achievements.description')}
      />

      {/* Hero Progress Banner */}
      <Card className="relative overflow-hidden border-primary/35 bg-gradient-to-br from-card via-card to-primary/10">
        <CardContent className="grid grid-cols-1 gap-5 p-5 md:grid-cols-12 md:items-center">
          <div className="flex items-center gap-3.5 md:col-span-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/35 bg-primary/15 text-primary shadow-sm">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t('journeyPages.achievements.milestoneProgress')}
              </p>
              <p className="text-xl font-bold text-foreground sm:text-2xl">
                {stats.unlocked}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  {t('journeyPages.achievements.ofTotalUnlocked', { total: stats.total })}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card/70 px-4 py-3 md:col-span-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t('journeyPages.achievements.totalEarned')}
              </p>
              <p className="font-mono text-lg font-bold text-foreground">
                ×{stats.totalMilestonesEarned.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 md:col-span-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {t('journeyPages.achievements.completion')}
              </span>
              <span className="font-mono font-semibold text-primary">{stats.pct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-elevated">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${stats.pct}%` }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-primary/80 to-primary"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Unified Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              {
                id: 'all',
                label: t('journeyPages.achievements.tabAll', { count: stats.total }),
              },
              {
                id: 'unlocked',
                label: t('journeyPages.achievements.tabUnlocked', { count: stats.unlocked }),
              },
              {
                id: 'locked',
                label: t('journeyPages.achievements.tabLocked', { count: stats.locked }),
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                statusFilter === tab.id
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border bg-elevated/50 text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: t('journeyPages.achievements.catAll') },
              { id: 'github', label: t('journeyPages.achievements.catGithub') },
              { id: 'journey', label: t('journeyPages.achievements.catJourney') },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={cn(
                'cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
                categoryFilter === cat.id
                  ? 'border-primary/60 bg-primary/12 text-primary'
                  : 'border-border bg-elevated/40 text-muted-foreground hover:text-foreground',
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LoadingSkeleton className="h-44" />
          <LoadingSkeleton className="h-44" />
          <LoadingSkeleton className="h-44" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {t('journeyPages.achievements.empty')}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((a, idx) => {
            const pct = getProgressPercent(a);
            const hasTotals = typeof a.currentValue === 'number' && typeof a.targetValue === 'number';
            const remaining = hasTotals
              ? Math.max(0, (a.targetValue ?? 0) - (a.currentValue ?? 0))
              : 0;
            const timesEarned = a.timesEarned ?? (a.unlocked ? 1 : 0);

            return (
              <motion.div
                key={a.code}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.035, duration: 0.24 }}
                whileHover={{ y: -2 }}
              >
                <Card
                  className={cn(
                    'flex h-full flex-col justify-between transition-all',
                    a.unlocked
                      ? 'border-primary/45 bg-gradient-to-br from-card to-primary/[0.08] shadow-sm hover:border-primary/70 hover:shadow-md'
                      : 'border-border bg-card/75 opacity-90 hover:opacity-100',
                  )}
                >
                  <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          a.unlocked
                            ? 'bg-primary/15 text-primary ring-1 ring-primary/25'
                            : 'bg-elevated text-muted-foreground',
                        )}
                      >
                        {a.unlocked ? (
                          <Award className="h-5 w-5" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <CardTitle className="text-sm font-semibold leading-snug">
                            {a.title}
                          </CardTitle>
                        </div>
                        <CardDescription className="text-xs leading-relaxed">
                          {a.description}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge
                      variant={a.unlocked ? 'productive' : 'neutral'}
                      className="shrink-0"
                    >
                      {a.unlocked ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          {t('journeyPages.achievements.badgeUnlocked')}
                        </span>
                      ) : (
                        t('journeyPages.achievements.badgeLocked')
                      )}
                    </Badge>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-0 text-xs">
                    {a.unlocked && hasTotals ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/[0.08] px-3 py-2">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {t('journeyPages.achievements.totalAchieved')}
                          </p>
                          <p className="font-mono text-base font-bold text-foreground">
                            {(a.currentValue ?? 0).toLocaleString()}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                              {a.unitLabel ?? ''}
                            </span>
                          </p>
                        </div>
                        {timesEarned > 1 ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-primary">
                            {t('journeyPages.achievements.timesEarned', {
                              count: timesEarned.toLocaleString(),
                            })}
                          </span>
                        ) : (
                          <span className="rounded-full border border-[color:var(--success)]/35 bg-[color:var(--success)]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[color:var(--success)]">
                            {t('journeyPages.achievements.goalMet')}
                          </span>
                        )}
                      </div>
                    ) : null}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                        <span>{a.progressText}</span>
                        <span>
                          {a.unlocked
                            ? '100%'
                            : remaining > 0
                              ? t('journeyPages.achievements.remainingPct', {
                                  remaining: remaining.toLocaleString(),
                                  pct,
                                })
                              : `${pct}%`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-500',
                            a.unlocked
                              ? 'bg-gradient-to-r from-primary/80 to-primary'
                              : 'bg-muted-foreground/45',
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[10px] text-muted-foreground">
                      <span className="uppercase tracking-wider">{a.category}</span>
                      {a.unlocked && a.unlockedAt ? (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Calendar className="h-3 w-3" />
                          {new Date(a.unlockedAt).toLocaleDateString()}
                        </span>
                      ) : (
                        <span>
                          {t('journeyPages.achievements.targetLabel', {
                            target: (a.targetValue ?? 1).toLocaleString(),
                          })}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
