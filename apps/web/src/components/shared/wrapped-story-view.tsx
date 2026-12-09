'use client';

import type { WrappedReportRecord } from '@devtrack/shared-types';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  GitCommitHorizontal,
  Laptop,
  Printer,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface WrappedStoryViewProps {
  report: WrappedReportRecord;
}

export function WrappedStoryView({ report }: WrappedStoryViewProps) {
  const [slide, setSlide] = useState(0);

  const slides = [
    {
      title: report.label,
      subtitle: 'Your Developer Journey Snapshot',
      gradient: 'from-sky-950/90 via-indigo-950/80 to-purple-950/90',
      icon: <Sparkles className="h-8 w-8 text-purple-300" />,
      content: (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatPill label="Contributions" value={String(report.githubHighlights.totalContributions)} />
          <StatPill label="Commits" value={String(report.githubHighlights.totalCommits)} />
          <StatPill label="Productive Hours" value={`${report.productivityHighlights.totalProductiveHours}h`} />
          <StatPill label="Active Dev Days" value={String(report.githubHighlights.activeDevelopmentDays)} />
        </div>
      ),
    },
    {
      title: 'GitHub Highlights',
      subtitle: '24/7 development output across repositories',
      gradient: 'from-slate-950 via-sky-950/90 to-cyan-950/80',
      icon: <GitCommitHorizontal className="h-8 w-8 text-sky-300" />,
      content: (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatPill label="Repos Worked On" value={String(report.githubHighlights.repositoriesWorkedOn)} />
          <StatPill label="PRs Opened / Merged" value={`${report.githubHighlights.pullRequestsOpened} / ${report.githubHighlights.pullRequestsMerged}`} />
          <StatPill label="Issues Created / Closed" value={`${report.githubHighlights.issuesCreated} / ${report.githubHighlights.issuesClosed}`} />
          <StatPill label="Reviews Completed" value={String(report.githubHighlights.reviewsCompleted)} />
          <StatPill label="Longest Streak" value={`${report.githubHighlights.longestStreakDays} days`} />
          <StatPill
            label="Commit Growth"
            value={
              report.comparisons.commitGrowthPercent !== null
                ? `${report.comparisons.commitGrowthPercent >= 0 ? '+' : ''}${report.comparisons.commitGrowthPercent}%`
                : 'Baseline'
            }
          />
        </div>
      ),
    },
    {
      title: 'Desktop Productivity',
      subtitle: 'Tracked during your scheduled working hours',
      gradient: 'from-emerald-950/90 via-zinc-950 to-teal-950/80',
      icon: <Laptop className="h-8 w-8 text-emerald-300" />,
      content: (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatPill label="Productive Time" value={`${report.productivityHighlights.totalProductiveHours}h`} />
          <StatPill label="Distraction Time" value={`${report.productivityHighlights.totalDistractionHours}h`} />
          <StatPill label="Idle Time" value={`${report.productivityHighlights.totalIdleHours}h`} />
          <StatPill label="Most Used App" value={report.productivityHighlights.mostUsedApp ?? '—'} />
          <StatPill label="Top Distraction" value={report.productivityHighlights.mostDistractingApp ?? 'None'} />
          <StatPill label="Longest Focus" value={`${report.productivityHighlights.longestFocusMinutes}m`} />
        </div>
      ),
    },
    {
      title: 'Developer Identity & Milestones',
      subtitle: 'Privacy-safe summary (never exposes private repository details)',
      gradient: 'from-purple-950/90 via-fuchsia-950/70 to-zinc-950',
      icon: <Code2 className="h-8 w-8 text-fuchsia-300" />,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <StatPill label="Top Language" value={report.developerHighlights.mostUsedLanguage ?? '—'} />
            <StatPill label="Top Technology" value={report.developerHighlights.mostExploredTechnology ?? '—'} />
            <StatPill label="Most Active Repo" value={report.developerHighlights.mostActiveRepository ?? '—'} />
            <StatPill label="Projects Completed" value={String(report.developerHighlights.projectsCompleted)} />
            <StatPill label="Journal Entries" value={String(report.developerHighlights.journalEntriesCount)} />
            <StatPill label="Snapshot Status" value={report.snapshotLocked ? 'Locked Snapshot' : 'Live Period'} />
          </div>
          {report.milestones.length > 0 ? (
            <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-left">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
                <Trophy className="h-3.5 w-3.5" /> Recorded Milestones
              </p>
              <ul className="space-y-1.5 text-xs text-zinc-200">
                {report.milestones.map((m, i) => (
                  <li key={`${m.title}-${i}`} className="flex justify-between">
                    <span>{m.title}</span>
                    <span className="font-mono text-zinc-400">
                      {new Date(m.date).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ),
    },
  ];

  const current = slides[slide];

  return (
    <div className="space-y-5">
      <motion.div
        key={slide}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card
          className={`overflow-hidden border-white/10 bg-gradient-to-br ${current.gradient} p-8 text-white shadow-2xl`}
        >
          <CardContent className="space-y-6 p-0">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Badge variant="wrapped">
                  Slide {slide + 1} of {slides.length}
                </Badge>
                <h2 className="text-3xl font-bold tracking-tight">{current.title}</h2>
                <p className="text-sm text-zinc-300">{current.subtitle}</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/5 p-3">
                {current.icon}
              </div>
            </div>

            {current.content}

            <div className="flex items-center justify-between pt-4">
              <div className="flex gap-1.5">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSlide(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === slide ? 'w-8 bg-white' : 'w-2 bg-white/30'
                    }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-white/20 text-white hover:bg-white/10"
                  onClick={() => window.print()}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Export PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="border-white/20 text-white hover:bg-white/10"
                  disabled={slide === 0}
                  onClick={() => setSlide((s) => Math.max(0, s - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="border-white/20 text-white hover:bg-white/10"
                  disabled={slide === slides.length - 1}
                  onClick={() => setSlide((s) => Math.min(slides.length - 1, s + 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/25 p-4">
      <p className="text-[11px] uppercase tracking-wider text-zinc-400">{label}</p>
      <p className="mt-1 truncate text-2xl font-bold text-white">{value}</p>
    </div>
  );
}
