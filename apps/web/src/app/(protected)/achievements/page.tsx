'use client';

import { Lock } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { devtrackService } from '@/services/devtrack.service';

function parseProgressPercent(progressText: string | undefined, unlocked: boolean): number {
  if (unlocked) return 100;
  if (!progressText) return 0;
  const match = progressText.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  const current = Number(match[1]);
  const target = Number(match[2]);
  if (!Number.isFinite(current) || !Number.isFinite(target) || target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
}

export default function AchievementsPage() {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const { data: achievements, isLoading } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => devtrackService.listAchievements(),
  });

  const stats = useMemo(() => {
    const list = achievements ?? [];
    const total = list.length;
    const unlocked = list.filter((a) => a.unlocked).length;
    const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;
    return { total, unlocked, locked: total - unlocked, pct };
  }, [achievements]);

  const filtered = useMemo(() => {
    const list = achievements ?? [];
    if (filter === 'unlocked') return list.filter((a) => a.unlocked);
    if (filter === 'locked') return list.filter((a) => !a.unlocked);
    return list;
  }, [achievements, filter]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Achievements"
        description="Unlocked strictly from verified GitHub contributions, completed projects, and journal consistency."
      />

      {/* Overall Achievement Progress Hero */}
      <Card className="relative overflow-hidden border-primary/30 bg-gradient-to-br from-card via-card to-primary/10">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/15 text-primary shadow-sm">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Milestone Progress
              </p>
              <p className="text-xl font-bold text-foreground sm:text-2xl">
                {stats.unlocked}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  of {stats.total} unlocked
                </span>
              </p>
            </div>
          </div>

          <div className="w-full space-y-1.5 sm:max-w-xs">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Completion</span>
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

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All (${stats.total})` },
            { id: 'unlocked', label: `Unlocked (${stats.unlocked})` },
            { id: 'locked', label: `Locked (${stats.locked})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              filter === tab.id
                ? 'border-primary bg-primary/15 text-primary'
                : 'border-border bg-card text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LoadingSkeleton className="h-36" />
          <LoadingSkeleton className="h-36" />
          <LoadingSkeleton className="h-36" />
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No achievements in this category yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a, idx) => {
            const pct = parseProgressPercent(a.progressText, a.unlocked);
            return (
              <motion.div
                key={a.code}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.25 }}
                whileHover={{ y: -2 }}
              >
                <Card
                  className={cn(
                    'h-full transition-colors',
                    a.unlocked
                      ? 'border-primary/45 bg-gradient-to-br from-card to-primary/[0.07] shadow-sm'
                      : 'border-border bg-card/70 opacity-85 hover:opacity-100',
                  )}
                >
                  <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                          a.unlocked
                            ? 'bg-primary/15 text-primary'
                            : 'bg-elevated text-muted-foreground',
                        )}
                      >
                        {a.unlocked ? (
                          <Award className="h-4 w-4" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <CardTitle className="text-sm font-semibold leading-snug">
                          {a.title}
                        </CardTitle>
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
                          Unlocked
                        </span>
                      ) : (
                        'Locked'
                      )}
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-2 pt-0 text-xs">
                    <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                      <span>{a.progressText}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-500',
                          a.unlocked ? 'bg-primary' : 'bg-muted-foreground/40',
                        )}
                        style={{ width: `${pct}%` }}
                      />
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
