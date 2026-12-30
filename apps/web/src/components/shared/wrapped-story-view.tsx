'use client';

import type { WrappedReportRecord } from '@devtrack/shared-types';
import {
  ChevronLeft,
  ChevronRight,
  Cup,
  Printer,
} from '@gravity-ui/icons';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarClock,
  ChartNoAxesCombined,
  Download,
  EyeOff,
  Flame,
  FolderGit2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Terminal,
  Trash2,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { WrappedIllustration3D } from '@/components/shared/wrapped-illustrations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { resolveUserAvatar } from '@/lib/avatar';
import { downloadWrappedPngCard } from '@/lib/wrapped-card-export';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

interface WrappedStoryViewProps {
  report: WrappedReportRecord;
  readOnly?: boolean;
}

const SLIDE_DURATION_MS = 6500;

function AnimatedNumber({
  value,
  suffix = '',
  prefix = '',
  decimals = 0,
}: {
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const duration = 720;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString();

  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

function GrowthBadge({
  value,
  baselineLabel,
}: {
  value: number | null;
  baselineLabel: string;
}) {
  if (value === null || value === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[#93C5FD]">
        <ChartNoAxesCombined className="h-5 w-5 shrink-0 text-[#60A5FA]" />
        <span>{value === 0 ? '0%' : baselineLabel}</span>
      </span>
    );
  }
  if (value < 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[#FCA5A5]">
        <TrendingDown className="h-5 w-5 shrink-0 text-[#F06464]" />
        <span>{value}%</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[#6EE7B7]">
      <TrendingUp className="h-5 w-5 shrink-0 text-[#35C98A]" />
      <span>+{value}%</span>
    </span>
  );
}

function getDeveloperArchetype(
  report: WrappedReportRecord,
  t: (key: string) => string,
): {
  title: string;
  tagline: string;
  accent: string;
} {
  const { totalCommits, longestStreakDays, pullRequestsMerged } = report.githubHighlights;
  const { totalProductiveHours, totalDistractionHours, longestFocusMinutes } =
    report.productivityHighlights;

  if (longestStreakDays >= 14 || totalCommits >= 100) {
    return {
      title: t('recapsPages.story.archetypeShipperTitle'),
      tagline: t('recapsPages.story.archetypeShipperTagline'),
      accent: 'from-[#FF7133] via-[#FF8957] to-[#F5B942]',
    };
  }
  if (
    longestFocusMinutes >= 60 ||
    (totalProductiveHours > 0 && totalProductiveHours >= totalDistractionHours * 3)
  ) {
    return {
      title: t('recapsPages.story.archetypeFocusTitle'),
      tagline: t('recapsPages.story.archetypeFocusTagline'),
      accent: 'from-[#35C98A] via-[#2DD4BF] to-[#60A5FA]',
    };
  }
  if (pullRequestsMerged >= 5) {
    return {
      title: t('recapsPages.story.archetypeCollabTitle'),
      tagline: t('recapsPages.story.archetypeCollabTagline'),
      accent: 'from-[#60A5FA] via-[#818CF8] to-[#A78BFA]',
    };
  }
  return {
    title: t('recapsPages.story.archetypeCraftTitle'),
    tagline: t('recapsPages.story.archetypeCraftTagline'),
    accent: 'from-[#FF7133] via-[#A78BFA] to-[#60A5FA]',
  };
}

interface StorySlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  gradient: string;
  orbA: string;
  orbB: string;
  illustration: 'hero' | 'github' | 'productivity' | 'stack' | 'timeline' | 'persona';
  content: ReactNode;
}

export function WrappedStoryView({ report, readOnly = false }: WrappedStoryViewProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const [slide, setSlide] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [maskPrivateRepos, setMaskPrivateRepos] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [shareLinks, setShareLinks] = useState<
    Array<{
      shareId: string;
      reportId: string;
      periodType: 'monthly' | 'yearly';
      maskPrivateRepos: boolean;
      expiresAt: string;
      viewsCount: number;
      createdAt: string;
    }>
  >([]);

  useEffect(() => {
    if (readOnly) return;
    devtrackService
      .listWrappedShareLinks()
      .then((list) => setShareLinks(list.filter((l) => l.reportId === report.id)))
      .catch(() => {});
  }, [readOnly, report.id]);

  const handleCreateShareLink = async () => {
    if (!report.id || sharing) return;
    try {
      setSharing(true);
      const res = await devtrackService.createWrappedShareLink({
        reportId: report.id,
        periodType: report.periodType,
        maskPrivateRepos,
        expiresInDays: 14,
      });
      const url = `${window.location.origin}/share/wrapped/${res.token}`;
      await navigator.clipboard.writeText(url);
      setShareLinks((prev) => [
        {
          shareId: res.shareId,
          reportId: res.reportId,
          periodType: res.periodType,
          maskPrivateRepos: res.maskPrivateRepos,
          expiresAt: res.expiresAt,
          viewsCount: 0,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      toast.success(
        t('recapsPages.story.toastShareCopiedTitle'),
        t('recapsPages.story.toastShareCopiedDesc'),
      );
    } catch (err) {
      toast.error(
        t('recapsPages.story.toastShareFailedTitle'),
        err instanceof Error ? err.message : t('recapsPages.story.toastShareFailedDesc'),
      );
    } finally {
      setSharing(false);
    }
  };

  const handleRevokeShareLink = async (shareId: string) => {
    try {
      await devtrackService.revokeWrappedShareLink(shareId);
      setShareLinks((prev) => prev.filter((l) => l.shareId !== shareId));
      toast.info(
        t('recapsPages.story.toastRevokedTitle'),
        t('recapsPages.story.toastRevokedDesc'),
      );
    } catch {
      toast.error(
        t('recapsPages.story.toastRevokeFailedTitle'),
        t('recapsPages.story.toastRevokeFailedDesc'),
      );
    }
  };

  const avatarUrl = resolveUserAvatar(user?.avatarUrl, user?.username ?? 'devtrack');
  const archetype = useMemo(() => getDeveloperArchetype(report, t), [report, t]);
  const topRepos = report.developerHighlights.topRepositories ?? [];
  const maxRepoCommits = Math.max(1, topRepos[0]?.commits ?? 1);

  const totalTrackedHours =
    report.productivityHighlights.totalProductiveHours +
    report.productivityHighlights.totalDistractionHours +
    report.productivityHighlights.totalIdleHours;
  const productivePct =
    totalTrackedHours > 0
      ? Math.round((report.productivityHighlights.totalProductiveHours / totalTrackedHours) * 100)
      : 0;
  const distractionPct =
    totalTrackedHours > 0
      ? Math.round((report.productivityHighlights.totalDistractionHours / totalTrackedHours) * 100)
      : 0;
  const idlePct = totalTrackedHours > 0 ? Math.max(0, 100 - productivePct - distractionPct) : 0;

  const commitGrowth = report.comparisons.commitGrowthPercent;

  const slides: StorySlide[] = useMemo(
    () => [
      {
        id: 'hero',
        kicker:
          report.periodType === 'yearly'
            ? t('recapsPages.story.kickerYearly')
            : t('recapsPages.story.kickerMonthly'),
        title: report.label,
        subtitle: t('recapsPages.story.heroSubtitle'),
        gradient: 'from-[#111318] via-[#1B1E28] to-[#7C2D12]/90',
        orbA: 'bg-[#FF7133]/30',
        orbB: 'bg-[#F5B942]/20',
        illustration: 'hero',
        content: (
          <div className="space-y-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-4 rounded-2xl border border-white/12 bg-black/30 p-5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:p-6"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FF8957]">
                  {t('recapsPages.story.headlineContributions')}
                </p>
                <p className="mt-1 text-4xl font-black tracking-tight text-white sm:text-6xl">
                  <AnimatedNumber value={report.githubHighlights.totalContributions} />
                </p>
                <p className="mt-1.5 text-xs text-white/70">
                  {t('recapsPages.story.acrossActiveDaysPrefix')}{' '}
                  <strong className="text-white">
                    {report.githubHighlights.activeDevelopmentDays}
                  </strong>{' '}
                  {t('recapsPages.story.acrossActiveDaysSuffix')}
                </p>
              </div>

              {user ? (
                <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 backdrop-blur-sm">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#FF7133] shadow-lg shadow-[#FF7133]/25">
                    <img
                      src={avatarUrl}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{user.name}</p>
                    <p className="truncate font-mono text-[11px] text-white/65">
                      @{user.username}
                    </p>
                  </div>
                </div>
              ) : null}
            </motion.div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <AnimatedStatCard
                index={0}
                label={t('recapsPages.story.statCommits')}
                value={<AnimatedNumber value={report.githubHighlights.totalCommits} />}
              />
              <AnimatedStatCard
                index={1}
                label={t('recapsPages.story.statProductiveHours')}
                value={
                  <AnimatedNumber
                    value={report.productivityHighlights.totalProductiveHours}
                    decimals={1}
                    suffix="h"
                  />
                }
              />
              <AnimatedStatCard
                index={2}
                label={t('recapsPages.story.statActiveDevDays')}
                value={<AnimatedNumber value={report.githubHighlights.activeDevelopmentDays} />}
              />
              <AnimatedStatCard
                index={3}
                label={t('recapsPages.story.statLongestStreak')}
                value={
                  <AnimatedNumber
                    value={report.githubHighlights.longestStreakDays}
                    suffix="d"
                  />
                }
              />
            </div>
          </div>
        ),
      },
      {
        id: 'github',
        kicker: t('recapsPages.story.kickerGithub'),
        title: t('recapsPages.story.githubTitle'),
        subtitle: t('recapsPages.story.githubSubtitle'),
        gradient: 'from-[#0F1420] via-[#162033] to-[#1E3A5F]',
        orbA: 'bg-[#60A5FA]/30',
        orbB: 'bg-[#38BDF8]/20',
        illustration: 'github',
        content: (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <AnimatedStatCard
              index={0}
              label={t('recapsPages.story.statReposWorkedOn')}
              value={<AnimatedNumber value={report.githubHighlights.repositoriesWorkedOn} />}
            />
            <AnimatedStatCard
              index={1}
              label={t('recapsPages.story.statPrsOpenedMerged')}
              value={`${report.githubHighlights.pullRequestsOpened} / ${report.githubHighlights.pullRequestsMerged}`}
            />
            <AnimatedStatCard
              index={2}
              label={t('recapsPages.story.statIssuesCreatedClosed')}
              value={`${report.githubHighlights.issuesCreated} / ${report.githubHighlights.issuesClosed}`}
            />
            <AnimatedStatCard
              index={3}
              label={t('recapsPages.story.statReviewsCompleted')}
              value={<AnimatedNumber value={report.githubHighlights.reviewsCompleted} />}
            />
            <AnimatedStatCard
              index={4}
              label={t('recapsPages.story.statLongestStreak')}
              value={
                <AnimatedNumber
                  value={report.githubHighlights.longestStreakDays}
                  suffix={t('recapsPages.story.daysSuffix')}
                />
              }
            />
            <AnimatedStatCard
              index={5}
              label={t('recapsPages.story.statCommitGrowth')}
              tone={
                commitGrowth === null || commitGrowth === 0
                  ? 'neutral'
                  : commitGrowth > 0
                    ? 'positive'
                    : 'negative'
              }
              value={
                <GrowthBadge
                  value={commitGrowth}
                  baselineLabel={t('recapsPages.story.baseline')}
                />
              }
            />
          </div>
        ),
      },
      {
        id: 'productivity',
        kicker: t('recapsPages.story.kickerProductivity'),
        title: t('recapsPages.story.productivityTitle'),
        subtitle: t('recapsPages.story.productivitySubtitle'),
        gradient: 'from-[#0D1916] via-[#132923] to-[#134E3A]',
        orbA: 'bg-[#35C98A]/30',
        orbB: 'bg-[#2DD4BF]/20',
        illustration: 'productivity',
        content: (
          <div className="space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white">
                  {t('recapsPages.story.timeComposition')}
                </span>
                <div className="flex flex-wrap gap-3 text-[11px] text-white/75">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#35C98A]" />
                    {t('recapsPages.story.productivePct', { pct: productivePct })}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#F06464]" />
                    {t('recapsPages.story.distractingPct', { pct: distractionPct })}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#F5B942]" />
                    {t('recapsPages.story.idlePct', { pct: idlePct })}
                  </span>
                </div>
              </div>
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${productivePct}%` }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full bg-[#35C98A]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${distractionPct}%` }}
                  transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full bg-[#F06464]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${idlePct}%` }}
                  transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full bg-[#F5B942]"
                />
              </div>
            </motion.div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <AnimatedStatCard
                index={0}
                label={t('recapsPages.story.statProductiveTime')}
                value={
                  <AnimatedNumber
                    value={report.productivityHighlights.totalProductiveHours}
                    decimals={1}
                    suffix="h"
                  />
                }
              />
              <AnimatedStatCard
                index={1}
                label={t('recapsPages.story.statDistractionTime')}
                value={
                  <AnimatedNumber
                    value={report.productivityHighlights.totalDistractionHours}
                    decimals={1}
                    suffix="h"
                  />
                }
              />
              <AnimatedStatCard
                index={2}
                label={t('recapsPages.story.statIdleTime')}
                value={
                  <AnimatedNumber
                    value={report.productivityHighlights.totalIdleHours}
                    decimals={1}
                    suffix="h"
                  />
                }
              />
              <AnimatedStatCard
                index={3}
                label={t('recapsPages.story.statMostUsedApp')}
                value={report.productivityHighlights.mostUsedApp ?? '—'}
              />
              <AnimatedStatCard
                index={4}
                label={t('recapsPages.story.statTopDistraction')}
                value={
                  report.productivityHighlights.mostDistractingApp ??
                  t('recapsPages.story.noneLabel')
                }
              />
              <AnimatedStatCard
                index={5}
                label={t('recapsPages.story.statLongestFocus')}
                value={
                  <AnimatedNumber
                    value={report.productivityHighlights.longestFocusMinutes}
                    suffix="m"
                  />
                }
              />
            </div>
          </div>
        ),
      },
      {
        id: 'stack',
        kicker: t('recapsPages.story.kickerStack'),
        title: t('recapsPages.story.stackTitle'),
        subtitle: t('recapsPages.story.stackSubtitle'),
        gradient: 'from-[#161224] via-[#211A36] to-[#4C1D95]/90',
        orbA: 'bg-[#A78BFA]/30',
        orbB: 'bg-[#F472B6]/20',
        illustration: 'stack',
        content: (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <AnimatedStatCard
                index={0}
                label={t('recapsPages.story.statTopLanguage')}
                value={report.developerHighlights.mostUsedLanguage ?? '—'}
              />
              <AnimatedStatCard
                index={1}
                label={t('recapsPages.story.statTopTechnology')}
                value={report.developerHighlights.mostExploredTechnology ?? '—'}
              />
              <AnimatedStatCard
                index={2}
                label={t('recapsPages.story.statMostActiveRepo')}
                value={report.developerHighlights.mostActiveRepository ?? '—'}
              />
            </div>

            {topRepos.length > 0 ? (
              <div className="rounded-2xl border border-white/12 bg-black/30 p-4 backdrop-blur-md">
                <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C4B5FD]">
                  <FolderGit2 className="h-3.5 w-3.5" /> {t('recapsPages.story.topRepositories')}
                </p>
                <div className="space-y-2.5">
                  {topRepos.map((repo, i) => {
                    const pct = Math.max(8, Math.round((repo.commits / maxRepoCommits) * 100));
                    return (
                      <div key={repo.name} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex min-w-0 items-center gap-1.5 font-medium text-white">
                            <span className="font-mono text-[10px] text-white/50">#{i + 1}</span>
                            <span className="truncate">{repo.name}</span>
                            {repo.visibility === 'private' ? (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/75">
                                <Lock className="h-2.5 w-2.5" />{' '}
                                {t('recapsPages.story.privateBadge')}
                              </span>
                            ) : null}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-white/75">
                            {t('recapsPages.story.commitsCount', { count: repo.commits })}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{
                              delay: 0.12 + i * 0.07,
                              duration: 0.65,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="h-full rounded-full bg-gradient-to-r from-[#FF7133] to-[#A78BFA]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        ),
      },
      {
        id: 'timeline',
        kicker: t('recapsPages.story.kickerTimeline'),
        title: t('recapsPages.story.timelineTitle', { label: report.label }),
        subtitle: t('recapsPages.story.timelineSubtitle'),
        gradient: 'from-[#11161F] via-[#1C1E2E] to-[#3B1D3B]',
        orbA: 'bg-[#FF7133]/25',
        orbB: 'bg-[#35C98A]/20',
        illustration: 'timeline',
        content: (
          <div className="rounded-2xl border border-white/12 bg-black/30 p-4 backdrop-blur-md sm:p-5">
            {report.milestones.length === 0 ? (
              <p className="py-6 text-center text-xs text-white/65">
                {t('recapsPages.story.emptyTimeline')}
              </p>
            ) : (
              <ol className="relative ml-2 space-y-4 border-l-2 border-[#FF7133]/40 pl-5">
                {report.milestones.slice(0, 6).map((m, i) => (
                  <motion.li
                    key={`${m.title}-${i}`}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.08 + i * 0.07, duration: 0.3 }}
                    className="relative"
                  >
                    <span className="absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[#FF7133] bg-[#111318] shadow-sm shadow-[#FF7133]/50" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-white sm:text-sm">{m.title}</p>
                      <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white/75">
                        {new Date(m.date).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] uppercase tracking-wider text-[#FF8957]">
                      {m.source}
                    </p>
                  </motion.li>
                ))}
              </ol>
            )}
          </div>
        ),
      },
      {
        id: 'persona',
        kicker: t('recapsPages.story.kickerPersona'),
        title: archetype.title,
        subtitle: archetype.tagline,
        gradient: 'from-[#141118] via-[#26171C] to-[#7C2D12]/90',
        orbA: 'bg-[#FF7133]/35',
        orbB: 'bg-[#A78BFA]/25',
        illustration: 'persona',
        content: (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="relative overflow-hidden rounded-2xl border border-white/15 bg-black/35 p-6 text-center backdrop-blur-md"
          >
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#FF7133] bg-black/40 p-1 shadow-xl shadow-[#FF7133]/30">
              <img
                src={avatarUrl}
                alt={user?.name ?? t('recapsPages.story.developerAvatarAlt')}
                className="h-full w-full rounded-full object-cover"
              />
            </div>

            <div
              className={cn(
                'mx-auto mb-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-r px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-black shadow-lg',
                archetype.accent,
              )}
            >
              <Zap className="h-3.5 w-3.5" />
              {t('recapsPages.story.personaBadge', { label: report.label })}
            </div>

            <h3 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
              {archetype.title}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs text-white/75 sm:text-sm">
              {archetype.tagline}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {report.developerHighlights.mostUsedLanguage ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                  <Terminal className="h-3 w-3 text-[#FF8957]" />
                  {report.developerHighlights.mostUsedLanguage}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                <Flame className="h-3 w-3 text-[#FF8957]" />
                {t('recapsPages.story.bestStreakPill', {
                  days: report.githubHighlights.longestStreakDays,
                })}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                <GrowthBadge
                  value={commitGrowth}
                  baselineLabel={t('recapsPages.story.baseline')}
                />
              </span>
            </div>
          </motion.div>
        ),
      },
    ],
    [
      archetype,
      avatarUrl,
      commitGrowth,
      distractionPct,
      idlePct,
      maxRepoCommits,
      productivePct,
      report,
      t,
      topRepos,
      user,
    ],
  );

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, nextIndex));
      setDirection(clamped >= slide ? 1 : -1);
      setSlide(clamped);
      setProgress(0);
    },
    [slide, slides.length],
  );

  useEffect(() => {
    if (!isPlaying) return;
    const stepMs = 50;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / SLIDE_DURATION_MS) * 100;
        if (next >= 100) {
          if (slide < slides.length - 1) {
            setDirection(1);
            setSlide((s) => Math.min(slides.length - 1, s + 1));
            return 0;
          }
          setIsPlaying(false);
          return 100;
        }
        return next;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, slide, slides.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(slide + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(slide - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goToSlide, slide]);

  const current = slides[slide];

  return (
    <div className="space-y-6">
      <Card
        className={cn(
          'relative overflow-hidden border-[#303641] bg-gradient-to-br text-[#F5F5F5] shadow-2xl transition-colors duration-700',
          current.gradient,
        )}
      >
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, 28, -18, 0], y: [0, -22, 16, 0], scale: [1, 1.12, 0.94, 1] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className={cn(
            'pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-[95px]',
            current.orbA,
          )}
        />
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, -24, 20, 0], y: [0, 18, -16, 0], scale: [1, 0.92, 1.1, 1] }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          className={cn(
            'pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full blur-[95px]',
            current.orbB,
          )}
        />

        <CardContent className="relative z-10 space-y-6 p-5 sm:p-8">
          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label={t('recapsPages.story.slidesAria')}
          >
            {slides.map((s, idx) => {
              const fill = idx < slide ? 100 : idx === slide ? progress : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === slide}
                  aria-label={t('recapsPages.story.slideTabAria', {
                    index: idx + 1,
                    title: s.title,
                  })}
                  onClick={() => goToSlide(idx)}
                  className="group relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/20 transition-all hover:h-2"
                >
                  <span
                    className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#FF7133] to-[#FF9B6A]"
                    style={{ width: `${fill}%` }}
                  />
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={current.id}
              custom={direction}
              initial={{ opacity: 0, x: direction * 36, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction * -36, scale: 0.98 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default" className="bg-[#FF7133] text-white">
                      {current.kicker}
                    </Badge>
                    <span className="font-mono text-[11px] text-white/60">
                      {slide + 1} / {slides.length}
                    </span>
                  </div>
                  <motion.h2
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06, duration: 0.3 }}
                    className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl"
                  >
                    {current.title}
                  </motion.h2>
                  <p className="max-w-xl text-xs text-white/75 sm:text-sm">
                    {current.subtitle}
                  </p>
                </div>

                <div className="hidden shrink-0 sm:block">
                  <WrappedIllustration3D variant={current.illustration} />
                </div>
              </div>

              {current.content}
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!isPlaying && slide === slides.length - 1 && progress >= 100) {
                    setSlide(0);
                    setProgress(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className="border-white/20 bg-white/5 text-white hover:bg-white/15"
              >
                {!isPlaying && slide === slides.length - 1 && progress >= 100 ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t('recapsPages.story.replay')}
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    {t('recapsPages.story.pause')}
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    {t('recapsPages.story.play')}
                  </>
                )}
              </Button>
              <span className="hidden text-[11px] text-white/50 sm:inline">
                {t('recapsPages.story.keyboardHint')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!readOnly ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={cn(
                      'border-white/20 bg-white/5 text-[#F5F5F5] hover:bg-white/15',
                      maskPrivateRepos && 'border-primary/60 bg-primary/20 text-white',
                    )}
                    onClick={() => setMaskPrivateRepos((v) => !v)}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    {maskPrivateRepos
                      ? t('recapsPages.story.privateMasked')
                      : t('recapsPages.story.maskPrivate')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={sharing}
                    className="border-white/20 bg-white/5 text-[#F5F5F5] hover:bg-white/15"
                    onClick={handleCreateShareLink}
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {sharing
                      ? t('recapsPages.story.creatingLink')
                      : t('recapsPages.story.shareLink')}
                  </Button>
                </>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-white/20 bg-white/5 text-[#F5F5F5] hover:bg-white/15"
                onClick={() =>
                  downloadWrappedPngCard(report, {
                    username: user?.username,
                    maskPrivateRepos,
                  })
                }
              >
                <Download className="h-3.5 w-3.5" />
                {t('recapsPages.story.pngCard')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-white/20 bg-white/5 text-[#F5F5F5] hover:bg-white/15"
                onClick={() => window.print()}
              >
                <Printer className="h-3.5 w-3.5" />
                {t('recapsPages.story.exportPdf')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t('recapsPages.story.prevSlideAria')}
                className="border-white/20 bg-white/5 text-[#F5F5F5] hover:bg-white/15"
                disabled={slide === 0}
                onClick={() => goToSlide(slide - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t('recapsPages.story.nextSlideAria')}
                className="border-white/20 bg-white/5 text-[#F5F5F5] hover:bg-white/15"
                disabled={slide === slides.length - 1}
                onClick={() => goToSlide(slide + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryTile
          label={t('recapsPages.story.tilePersona')}
          value={archetype.title}
          sub={report.label}
        />
        <SummaryTile
          label={t('recapsPages.story.tileTopRepo')}
          value={report.developerHighlights.mostActiveRepository ?? '—'}
          sub={
            report.developerHighlights.mostUsedLanguage ??
            t('recapsPages.story.acrossLanguages')
          }
        />
        <SummaryTile
          label={t('recapsPages.story.statMostUsedApp')}
          value={report.productivityHighlights.mostUsedApp ?? '—'}
          sub={t('recapsPages.story.hoursProductive', {
            hours: report.productivityHighlights.totalProductiveHours,
          })}
        />
        <SummaryTile
          label={t('recapsPages.story.tilePrsMerged')}
          value={String(report.githubHighlights.pullRequestsMerged)}
          sub={t('recapsPages.story.reviewsCompletedSub', {
            count: report.githubHighlights.reviewsCompleted,
          })}
        />
      </div>

      {report.milestones.length > 0 ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4 text-primary" />
              {t('recapsPages.story.journeyTimelineTitle', { label: report.label })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative ml-2 space-y-4 border-l-2 border-primary/35 pl-6">
              {report.milestones.map((m, idx) => (
                <li key={`${m.title}-${idx}`} className="relative">
                  <span className="absolute -left-[31px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-primary bg-card" />
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <Cup className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="text-sm font-medium text-foreground">{m.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {m.source}
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground">
                        {new Date(m.date).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      ) : null}

      {/* Active Public Share Links Manager */}
      {!readOnly && shareLinks.length > 0 ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Share2 className="h-4 w-4 text-primary" />
              {t('recapsPages.story.activeShareLinksTitle', { count: shareLinks.length })}
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border text-xs">
            {shareLinks.map((link) => (
              <div
                key={link.shareId}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {link.periodType}
                    </Badge>
                    <Badge variant={link.maskPrivateRepos ? 'productive' : 'neutral'}>
                      {link.maskPrivateRepos
                        ? t('recapsPages.story.privateReposMasked')
                        : t('recapsPages.story.fullVisibility')}
                    </Badge>
                    <span className="font-mono text-muted-foreground">
                      {link.viewsCount === 1
                        ? t('recapsPages.story.viewsOne')
                        : t('recapsPages.story.viewsMany', { count: link.viewsCount })}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {t('recapsPages.story.shareDatesMeta', {
                      created: new Date(link.createdAt).toLocaleDateString(),
                      expires: new Date(link.expiresAt).toLocaleDateString(),
                    })}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 text-[color:var(--danger)] hover:bg-[color:var(--danger)]/10 hover:text-[color:var(--danger)]"
                  onClick={() => void handleRevokeShareLink(link.shareId)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t('recapsPages.story.revoke')}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function AnimatedStatCard({
  label,
  value,
  index,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  index: number;
  tone?: 'default' | 'positive' | 'negative' | 'neutral';
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        delay: 0.08 + index * 0.055,
        duration: 0.34,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -2, scale: 1.015 }}
      className={cn(
        'rounded-xl border border-white/12 bg-black/30 p-3.5 backdrop-blur-md transition-colors hover:border-white/25 sm:p-4',
        tone === 'positive' && 'border-[#35C98A]/35 bg-[#35C98A]/10',
        tone === 'negative' && 'border-[#F06464]/35 bg-[#F06464]/10',
        tone === 'neutral' && 'border-[#60A5FA]/30 bg-[#60A5FA]/10',
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60 sm:text-[11px]">
        {label}
      </p>
      <div className="mt-1.5 truncate text-xl font-bold text-white sm:text-2xl">
        {value}
      </div>
    </motion.div>
  );
}

function SummaryTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <Card className="border-border bg-card transition-colors hover:border-primary/40">
      <CardContent className="p-4">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p className="mt-1 truncate text-sm font-bold text-foreground sm:text-base">
          {value}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
  );
}
