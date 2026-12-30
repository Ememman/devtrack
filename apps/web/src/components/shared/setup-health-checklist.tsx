'use client';

import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Circle,
  FlaskConical,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LearnMoreHover, NumberPopIn, SuccessCheck } from '@/components/ui/craft-transitions';
import { useGitHubSync } from '@/hooks/use-github-sync';
import { resolveOnboardingFlow } from '@/lib/demo-mode';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { devtrackService } from '@/services/devtrack.service';

interface SetupHealthChecklistProps {
  demoMode?: boolean;
  onEnableDemo?: () => void;
}

export function SetupHealthChecklist({
  demoMode = false,
  onEnableDemo,
}: SetupHealthChecklistProps) {
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const [showAllSteps, setShowAllSteps] = useState(false);
  const { isSyncing, requestSync } = useGitHubSync();

  const { data } = useQuery({
    queryKey: ['setup-health'],
    queryFn: () => devtrackService.getSetupHealth(),
    staleTime: 60_000,
  });

  const { data: ghSummary } = useQuery({
    queryKey: ['activities', 'summary'],
    queryFn: () => devtrackService.getActivitiesSummary(),
    staleTime: 60_000,
  });

  if (!data) return null;
  if (data.completionPercentage === 100 && collapsed) return null;

  const flow = resolveOnboardingFlow(data.steps);

  return (
    <Card className="relative overflow-hidden border-primary/25 bg-linear-to-br from-card via-card to-primary/6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 h-36 w-36 rounded-full bg-primary/12 blur-3xl"
      />
      <CardHeader className="relative pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-primary/35 bg-primary/12 text-primary">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm">
                {flow.stage === 'connect_github'
                  ? t('setup.titleConnectGithub')
                  : flow.stage === 'optional_sensors'
                    ? t('setup.titleOptionalSensors')
                    : t('setup.titleDefault')}
              </CardTitle>
              <CardDescription className="text-xs">
                <NumberPopIn value={data.completedCount} />{' '}
                {t('setup.ofTotalReady', { total: data.totalCount })} (
                <NumberPopIn value={`${data.completionPercentage}%`} />)
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={data.completionPercentage === 100 ? 'productive' : 'outline'}>
              {data.completionPercentage === 100 ? t('setup.allSet') : `${data.completionPercentage}%`}
            </Badge>
            <button
              type="button"
              aria-label={collapsed ? t('setup.expandAria') : t('setup.collapseAria')}
              onClick={() => setCollapsed((c) => !c)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/70 text-muted-foreground transition-colors hover:border-primary/45 hover:text-foreground"
            >
              {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${data.completionPercentage}%` }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-linear-to-r from-primary to-amber-400"
          />
        </div>
      </CardHeader>

      <AnimatePresence initial={false}>
        {!collapsed ? (
          <motion.div
            key="checklist-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <CardContent className="space-y-3 pt-0">
              {/* Stage 1: GitHub First */}
              {flow.stage === 'connect_github' && flow.githubStep ? (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/35 bg-surface/80 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-primary uppercase">
                      {t('setup.step1Core')}
                    </span>
                    <p className="text-sm font-semibold text-foreground">{flow.githubStep.title}</p>
                    <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
                      {flow.githubStep.detail} {t('setup.optionalSensorsLater')}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button asChild size="sm" className="rounded-xl">
                      <Link href={flow.githubStep.href}>
                        {t('setup.connectGithub')}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    {!demoMode && onEnableDemo ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={onEnableDemo}
                        className="rounded-xl"
                      >
                        <FlaskConical className="h-3.5 w-3.5" />
                        {t('setup.previewDemoData')}
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* Stage 2: First Real Insight + One Optional Sensor at a Time */}
              {flow.stage === 'optional_sensors' ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {/* Real Insight Card */}
                  <div className="flex flex-col justify-between gap-3 rounded-2xl border border-success/30 bg-success/6 p-4">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-success uppercase">
                        <Sparkles className="h-3 w-3" />
                        {t('setup.firstRealInsight')}
                      </span>
                      {(ghSummary?.totalCommits ?? 0) > 0 || (ghSummary?.totalRepositories ?? 0) > 0 ? (
                        <>
                          <p className="text-sm font-semibold text-foreground">
                            {t('setup.commitsAcrossRepos', {
                              commits: ghSummary?.totalCommits ?? 0,
                              repos: ghSummary?.totalRepositories ?? 0,
                            })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t('setup.prsMergedLive', {
                              prs: ghSummary?.totalPrsMerged ?? 0,
                            })}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-foreground">
                            {t('setup.runFirstSyncTitle')}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t('setup.runFirstSyncDesc')}
                          </p>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isSyncing}
                        onClick={requestSync}
                        className="rounded-xl"
                      >
                        <RefreshCw className={cn('h-3.5 w-3.5', isSyncing && 'animate-spin')} />
                        {isSyncing ? t('common.syncing') : t('setup.syncGithubNow')}
                      </Button>
                      <Link
                        href="/repositories"
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        {t('setup.viewRepositories')}
                      </Link>
                    </div>
                  </div>

                  {/* Next Single Optional Sensor */}
                  {flow.nextOptionalStep ? (
                    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-surface/80 p-4">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                          {t('setup.optionalRemaining', { count: flow.remainingOptionalCount })}
                        </span>
                        <p className="text-sm font-semibold text-foreground">
                          {flow.nextOptionalStep.title}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {flow.nextOptionalStep.detail}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Button asChild size="sm" variant="outline" className="rounded-xl">
                          <Link href={flow.nextOptionalStep.href}>
                            {t('setup.configureOptionalStep')}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                        <button
                          type="button"
                          onClick={() => setShowAllSteps((v) => !v)}
                          className="cursor-pointer font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {showAllSteps
                            ? t('setup.hideAllSteps')
                            : t('setup.allSteps', { count: data.totalCount })}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Full 5-step matrix (shown when complete or explicitly expanded) */}
              {showAllSteps || flow.stage === 'complete' ? (
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                  {data.steps.map((step, idx) => (
                    <Link
                      key={step.id}
                      href={step.href}
                      className={cn(
                        'group flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-xs transition-all duration-150 hover:-translate-y-0.5',
                        step.done
                          ? 'border-emerald-500/25 bg-emerald-500/4 hover:border-emerald-500/45'
                          : 'border-border/80 bg-surface/70 hover:border-primary/45 hover:bg-elevated/60',
                      )}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] text-muted-foreground">
                            0{idx + 1}
                          </span>
                          {step.done ? (
                            <SuccessCheck size={15} />
                          ) : (
                            <Circle className="h-3.5 w-3.5 text-muted-foreground/70" />
                          )}
                        </div>
                        <p className="font-semibold text-foreground">{step.title}</p>
                        <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                          {step.detail}
                        </p>
                      </div>
                      <LearnMoreHover className="text-[11px]">
                        {step.done ? t('setup.review') : t('setup.configure')}
                      </LearnMoreHover>
                    </Link>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Card>
  );
}
