'use client';

import type { WrappedReportRecord } from '@devtrack/shared-types';
import {
  ChevronLeft,
  ChevronRight,
  Code,
  CodeCommitHorizontal,
  Cup,
  Display,
  Printer,
} from '@gravity-ui/icons';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Terminal,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface WrappedStoryViewProps {
  report: WrappedReportRecord;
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
      // Ease out cubic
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

function getDeveloperArchetype(report: WrappedReportRecord): {
  title: string;
  tagline: string;
  accent: string;
} {
  const { totalCommits, longestStreakDays, pullRequestsMerged } = report.githubHighlights;
  const { totalProductiveHours, totalDistractionHours, longestFocusMinutes } =
    report.productivityHighlights;

  if (longestStreakDays >= 14 || totalCommits >= 100) {
    return {
      title: 'Relentless Shipper',
      tagline: 'Consistent momentum and high-velocity commits across your repositories.',
      accent: 'from-[#FF7133] via-[#FF8957] to-[#F5B942]',
    };
  }
  if (longestFocusMinutes >= 60 || (totalProductiveHours > 0 && totalProductiveHours >= totalDistractionHours * 3)) {
    return {
      title: 'Deep Focus Architect',
      tagline: 'Protected deep-work blocks with disciplined focus during working hours.',
      accent: 'from-[#35C98A] via-[#2DD4BF] to-[#60A5FA]',
    };
  }
  if (pullRequestsMerged >= 5) {
    return {
      title: 'Collaborative Builder',
      tagline: 'Shipping clean pull requests and driving projects forward steadily.',
      accent: 'from-[#60A5FA] via-[#818CF8] to-[#A78BFA]',
    };
  }
  return {
    title: 'Steady Craftsperson',
    tagline: 'Building real habits across code, focus sessions, and developer milestones.',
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
  icon: ReactNode;
  content: ReactNode;
}

export function WrappedStoryView({ report }: WrappedStoryViewProps) {
  const [slide, setSlide] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const archetype = useMemo(() => getDeveloperArchetype(report), [report]);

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

  const slides: StorySlide[] = useMemo(
    () => [
      {
        id: 'hero',
        kicker: report.periodType === 'yearly' ? 'YEAR IN CODE' : 'MONTHLY RECAP',
        title: report.label,
        subtitle: 'Your Developer Journey Snapshot — GitHub output, focus & growth in one story.',
        gradient: 'from-[#111318] via-[#1B1E28] to-[#7C2D12]/90',
        orbA: 'bg-[#FF7133]/30',
        orbB: 'bg-[#F5B942]/20',
        icon: <Flame className="h-7 w-7 text-[#FF8957]" />,
        content: (
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-white/12 bg-black/30 p-5 backdrop-blur-md sm:p-6"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FF8957]">
                Headline Contributions
              </p>
              <p className="mt-1 text-4xl font-black tracking-tight text-white sm:text-6xl">
                <AnimatedNumber value={report.githubHighlights.totalContributions} />
              </p>
              <p className="mt-1.5 text-xs text-white/70">
                Total contributions across{' '}
                <strong className="text-white">
                  {report.githubHighlights.activeDevelopmentDays}
                </strong>{' '}
                active development days
              </p>
            </motion.div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <AnimatedStatCard
                index={0}
                label="Commits"
                value={<AnimatedNumber value={report.githubHighlights.totalCommits} />}
              />
              <AnimatedStatCard
                index={1}
                label="Productive Hours"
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
                label="Active Dev Days"
                value={<AnimatedNumber value={report.githubHighlights.activeDevelopmentDays} />}
              />
              <AnimatedStatCard
                index={3}
                label="Longest Streak"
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
        kicker: '24/7 ENGINEERING',
        title: 'GitHub Highlights',
        subtitle: 'Every commit, pull request, issue, and review captured around the clock.',
        gradient: 'from-[#0F1420] via-[#162033] to-[#1E3A5F]',
        orbA: 'bg-[#60A5FA]/30',
        orbB: 'bg-[#38BDF8]/20',
        icon: <CodeCommitHorizontal className="h-7 w-7 text-[#60A5FA]" />,
        content: (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <AnimatedStatCard
              index={0}
              label="Repos Worked On"
              value={<AnimatedNumber value={report.githubHighlights.repositoriesWorkedOn} />}
            />
            <AnimatedStatCard
              index={1}
              label="PRs Opened / Merged"
              value={`${report.githubHighlights.pullRequestsOpened} / ${report.githubHighlights.pullRequestsMerged}`}
            />
            <AnimatedStatCard
              index={2}
              label="Issues Created / Closed"
              value={`${report.githubHighlights.issuesCreated} / ${report.githubHighlights.issuesClosed}`}
            />
            <AnimatedStatCard
              index={3}
              label="Reviews Completed"
              value={<AnimatedNumber value={report.githubHighlights.reviewsCompleted} />}
            />
            <AnimatedStatCard
              index={4}
              label="Longest Streak"
              value={
                <AnimatedNumber
                  value={report.githubHighlights.longestStreakDays}
                  suffix=" days"
                />
              }
            />
            <AnimatedStatCard
              index={5}
              label="Commit Growth"
              highlight={
                report.comparisons.commitGrowthPercent !== null &&
                report.comparisons.commitGrowthPercent >= 0
              }
              value={
                report.comparisons.commitGrowthPercent !== null ? (
                  <span className="inline-flex items-center gap-1">
                    <TrendingUp className="h-4 w-4 text-[#35C98A]" />
                    {report.comparisons.commitGrowthPercent >= 0 ? '+' : ''}
                    {report.comparisons.commitGrowthPercent}%
                  </span>
                ) : (
                  'Baseline'
                )
              }
            />
          </div>
        ),
      },
      {
        id: 'productivity',
        kicker: 'FOCUS & FLOW',
        title: 'Desktop Productivity',
        subtitle: 'Tracked during your scheduled working hours with automatic idle protection.',
        gradient: 'from-[#0D1916] via-[#132923] to-[#134E3A]',
        orbA: 'bg-[#35C98A]/30',
        orbB: 'bg-[#2DD4BF]/20',
        icon: <Display className="h-7 w-7 text-[#35C98A]" />,
        content: (
          <div className="space-y-5">
            {/* Animated Time Distribution Bar */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white">Time Composition</span>
                <div className="flex flex-wrap gap-3 text-[11px] text-white/75">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#35C98A]" />
                    Productive {productivePct}%
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#F06464]" />
                    Distracting {distractionPct}%
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#F5B942]" />
                    Idle {idlePct}%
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
                label="Productive Time"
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
                label="Distraction Time"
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
                label="Idle Time"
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
                label="Most Used App"
                value={report.productivityHighlights.mostUsedApp ?? '—'}
              />
              <AnimatedStatCard
                index={4}
                label="Top Distraction"
                value={report.productivityHighlights.mostDistractingApp ?? 'None'}
              />
              <AnimatedStatCard
                index={5}
                label="Longest Focus"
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
        kicker: 'STACK & MILESTONES',
        title: 'Developer Identity',
        subtitle: 'Your top language, most active repository, and recorded milestones.',
        gradient: 'from-[#161224] via-[#211A36] to-[#4C1D95]/90',
        orbA: 'bg-[#A78BFA]/30',
        orbB: 'bg-[#F472B6]/20',
        icon: <Code className="h-7 w-7 text-[#A78BFA]" />,
        content: (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <AnimatedStatCard
                index={0}
                label="Top Language"
                value={report.developerHighlights.mostUsedLanguage ?? '—'}
              />
              <AnimatedStatCard
                index={1}
                label="Top Technology"
                value={report.developerHighlights.mostExploredTechnology ?? '—'}
              />
              <AnimatedStatCard
                index={2}
                label="Most Active Repo"
                value={report.developerHighlights.mostActiveRepository ?? '—'}
              />
              <AnimatedStatCard
                index={3}
                label="Projects Completed"
                value={<AnimatedNumber value={report.developerHighlights.projectsCompleted} />}
              />
              <AnimatedStatCard
                index={4}
                label="Journal Entries"
                value={<AnimatedNumber value={report.developerHighlights.journalEntriesCount} />}
              />
              <AnimatedStatCard
                index={5}
                label="Snapshot Status"
                value={report.snapshotLocked ? 'Locked Snapshot' : 'Live Period'}
              />
            </div>

            {report.milestones.length > 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="rounded-xl border border-white/12 bg-black/30 p-4 text-left backdrop-blur-md"
              >
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FF8957]">
                  <Cup className="h-3.5 w-3.5" /> Recorded Milestones
                </p>
                <ul className="space-y-1.5 text-xs text-[#F5F5F5]">
                  {report.milestones.map((m, i) => (
                    <li key={`${m.title}-${i}`} className="flex items-center justify-between gap-2">
                      <span className="truncate">{m.title}</span>
                      <span className="shrink-0 font-mono text-[#A0A6B2]">
                        {new Date(m.date).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ) : null}
          </div>
        ),
      },
      {
        id: 'persona',
        kicker: 'YOUR DEVELOPER PERSONA',
        title: archetype.title,
        subtitle: archetype.tagline,
        gradient: 'from-[#141118] via-[#26171C] to-[#7C2D12]/90',
        orbA: 'bg-[#FF7133]/35',
        orbB: 'bg-[#A78BFA]/25',
        icon: <Award className="h-7 w-7 text-[#F5B942]" />,
        content: (
          <div className="space-y-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className="relative overflow-hidden rounded-2xl border border-white/15 bg-black/35 p-6 text-center backdrop-blur-md"
            >
              <div
                className={cn(
                  'mx-auto mb-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-r px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-black shadow-lg',
                  archetype.accent,
                )}
              >
                <Zap className="h-3.5 w-3.5" />
                {report.label} Persona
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
                  {report.githubHighlights.longestStreakDays}d best streak
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                  <TrendingUp className="h-3 w-3 text-[#35C98A]" />
                  {report.githubHighlights.totalContributions} contributions
                </span>
              </div>
            </motion.div>
          </div>
        ),
      },
    ],
    [archetype, distractionPct, idlePct, productivePct, report],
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

  // Auto-advance Spotify Wrapped-style story progress timer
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

  // Keyboard navigation (Left / Right / Space)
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
        {/* Animated floating ambient aurora orbs */}
        <motion.div
          aria-hidden="true"
          animate={{
            x: [0, 28, -18, 0],
            y: [0, -22, 16, 0],
            scale: [1, 1.12, 0.94, 1],
          }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className={cn(
            'pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-[95px]',
            current.orbA,
          )}
        />
        <motion.div
          aria-hidden="true"
          animate={{
            x: [0, -24, 20, 0],
            y: [0, 18, -16, 0],
            scale: [1, 0.92, 1.1, 1],
          }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          className={cn(
            'pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full blur-[95px]',
            current.orbB,
          )}
        />

        <CardContent className="relative z-10 space-y-6 p-5 sm:p-8">
          {/* Spotify Wrapped-style segmented story progress bar */}
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Wrapped slides">
            {slides.map((s, idx) => {
              const fill = idx < slide ? 100 : idx === slide ? progress : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === slide}
                  aria-label={`Slide ${idx + 1}: ${s.title}`}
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

          {/* Animated slide transition container */}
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
              <div className="flex items-start justify-between gap-4">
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

                <motion.div
                  initial={{ rotate: -12, scale: 0.8, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className="hidden shrink-0 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md sm:flex"
                >
                  {current.icon}
                </motion.div>
              </div>

              {current.content}
            </motion.div>
          </AnimatePresence>

          {/* Bottom Controls */}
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
                    Replay
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Play
                  </>
                )}
              </Button>
              <span className="hidden text-[11px] text-white/50 sm:inline">
                Use ← / → or Space
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-white/20 bg-white/5 text-[#F5F5F5] hover:bg-white/15"
                onClick={() => window.print()}
              >
                <Printer className="h-3.5 w-3.5" />
                Export PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Previous slide"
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
                aria-label="Next slide"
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

      {/* Quick Glance Summary Strip below the animated deck */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryTile
          label="Persona"
          value={archetype.title}
          sub={report.label}
        />
        <SummaryTile
          label="Top Language"
          value={report.developerHighlights.mostUsedLanguage ?? '—'}
          sub={report.developerHighlights.mostActiveRepository ?? 'Across repos'}
        />
        <SummaryTile
          label="Most Used App"
          value={report.productivityHighlights.mostUsedApp ?? '—'}
          sub={`${report.productivityHighlights.totalProductiveHours}h productive`}
        />
        <SummaryTile
          label="PRs Merged"
          value={String(report.githubHighlights.pullRequestsMerged)}
          sub={`${report.githubHighlights.reviewsCompleted} reviews completed`}
        />
      </div>
    </div>
  );
}

function AnimatedStatCard({
  label,
  value,
  index,
  highlight = false,
}: {
  label: string;
  value: ReactNode;
  index: number;
  highlight?: boolean;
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
        highlight && 'border-[#35C98A]/35 bg-[#35C98A]/10',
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
