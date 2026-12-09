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
  Sparkles,
} from '@gravity-ui/icons';
import { motion } from 'framer-motion';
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
      gradient: 'from-[#191D24] via-[#232832] to-[#7C2D12]/90',
      icon: <Sparkles className="h-7 w-7 text-[#FF8957]" />,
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
      gradient: 'from-[#111318] via-[#191D24] to-[#1E3A5F]',
      icon: <CodeCommitHorizontal className="h-7 w-7 text-[#60A5FA]" />,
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
      gradient: 'from-[#111318] via-[#191D24] to-[#134E3A]',
      icon: <Display className="h-7 w-7 text-[#35C98A]" />,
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
      gradient: 'from-[#111318] via-[#232832] to-[#4C1D95]/85',
      icon: <Code className="h-7 w-7 text-[#A78BFA]" />,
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
            <div className="rounded-xl border border-white/10 bg-black/30 p-4 text-left">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FF8957]">
                <Cup className="h-3.5 w-3.5" /> Recorded Milestones
              </p>
              <ul className="space-y-1.5 text-xs text-[#F5F5F5]">
                {report.milestones.map((m, i) => (
                  <li key={`${m.title}-${i}`} className="flex justify-between">
                    <span>{m.title}</span>
                    <span className="font-mono text-[#A0A6B2]">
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
          className={`overflow-hidden border-[#303641] bg-gradient-to-br ${current.gradient} p-6 text-[#F5F5F5] shadow-2xl sm:p-8`}
        >
          <CardContent className="space-y-6 p-0">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <Badge variant="default">
                  Slide {slide + 1} of {slides.length}
                </Badge>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{current.title}</h2>
                <p className="text-sm text-[#A0A6B2]">{current.subtitle}</p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-white/5 p-3">
                {current.icon}
              </div>
            </div>

            {current.content}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <div className="flex gap-1.5">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSlide(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === slide ? 'w-8 bg-[#FF7133]' : 'w-2 bg-white/30'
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
                  className="border-white/20 bg-transparent text-[#F5F5F5] hover:bg-white/10"
                  onClick={() => window.print()}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Export PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="border-white/20 bg-transparent text-[#F5F5F5] hover:bg-white/10"
                  disabled={slide === 0}
                  onClick={() => setSlide((s) => Math.max(0, s - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="border-white/20 bg-transparent text-[#F5F5F5] hover:bg-white/10"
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
      <p className="text-[11px] uppercase tracking-wider text-[#A0A6B2]">{label}</p>
      <p className="mt-1 truncate text-2xl font-bold text-[#F5F5F5]">{value}</p>
    </div>
  );
}
