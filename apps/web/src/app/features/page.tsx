'use client';

import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Code2,
  Flame,
  FolderGit2,
  Gauge,
  GitPullRequest,
  Globe,
  Inbox,
  Kanban,
  Layers,
  Rocket,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ScrollReveal } from '@/components/landing/landing-interactive-sections';
import { LandingNextPageBanner, LandingShell } from '@/components/landing/landing-shell';
import { MovingSquaresGrid } from '@/components/landing/moving-squares-grid';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

type FeatureCategory = 'all' | 'github' | 'focus' | 'journey' | 'wrapped' | 'tools';

interface FeatureEntry {
  id: string;
  category: Exclude<FeatureCategory, 'all'>;
  badge: string;
  title: string;
  description: string;
  tags: string[];
  icon: typeof Activity;
}

const CATEGORIES: Array<{ id: FeatureCategory; label: string }> = [
  { id: 'all', label: 'All Features' },
  { id: 'github', label: 'GitHub & CI' },
  { id: 'focus', label: 'Focus & Time' },
  { id: 'journey', label: 'Developer Journey' },
  { id: 'wrapped', label: 'Wrapped & AI' },
  { id: 'tools', label: 'Dev Tools' },
];

const FEATURE_CATALOG: FeatureEntry[] = [
  {
    id: 'attention-inbox',
    category: 'github',
    badge: 'GITHUB TRIAGE',
    title: 'Attention Inbox',
    description:
      'Prioritized engineering inbox surfacing failing CI checks, pending PR reviews, and configurable stale pull requests across your repos.',
    tags: ['Failing CI', 'Reviews', 'Stale PRs'],
    icon: Inbox,
  },
  {
    id: 'ci-dora',
    category: 'github',
    badge: 'DORA METRICS',
    title: 'CI & Deployment Metrics',
    description:
      'Ingests GitHub workflow_run and deployment_status webhooks alongside Releases to compute CI pass rate, median duration, deploy frequency, CFR, and MTTR.',
    tags: ['Pass Rate', 'Deploy Freq', 'MTTR'],
    icon: Rocket,
  },
  {
    id: 'personal-repos',
    category: 'github',
    badge: 'SIGNAL ONLY',
    title: 'Personal & Collab Repo Sync',
    description:
      'Rate-limit aware incremental REST & GraphQL syncing with MongoDB TTL SyncLocks — automatically filtering out noisy organization repositories.',
    tags: ['GraphQL', 'SyncLock', 'No Org Noise'],
    icon: FolderGit2,
  },
  {
    id: 'engineering-metrics',
    category: 'github',
    badge: 'VELOCITY',
    title: 'PR Cycle Time & Contribution Heatmap',
    description:
      'Multi-year daily contribution heatmap with day-level activity drawers, PR merge rates, WIP age tracking, and commit-size distribution.',
    tags: ['Cycle Time', 'Heatmap', 'Multi-Year'],
    icon: GitPullRequest,
  },
  {
    id: 'vscode-extension',
    category: 'focus',
    badge: 'OPT-IN IDE',
    title: 'VS Code Extension',
    description:
      'Strictly opt-in VS Code telemetry tracking time per workspace basename, programming languageId, and Git branch via scoped write:ide tokens.',
    tags: ['Workspace', 'Language', 'Branch'],
    icon: Code2,
  },
  {
    id: 'calendar-deep-work',
    category: 'focus',
    badge: 'CALENDAR',
    title: 'Calendar Meeting Load vs. Deep Work',
    description:
      'Import read-only .ics URLs or files (titles stripped by default) to measure merged meeting hours, ≥90m uninterrupted focus blocks, and fragmentation.',
    tags: ['Read-Only .ics', '≥90m Blocks', 'SSRF-Safe'],
    icon: CalendarClock,
  },
  {
    id: 'focus-overlays',
    category: 'focus',
    badge: 'DEEP WORK',
    title: 'Floating Focus Timer Overlays',
    description:
      'Synchronized Pomodoro sessions with in-app floating pill, Document Picture-in-Picture mini-window, and always-on-top Electron overlay.',
    tags: ['PiP', 'Desktop Overlay', 'Pomodoro'],
    icon: Timer,
  },
  {
    id: 'time-engine',
    category: 'focus',
    badge: 'ACCURACY',
    title: 'Deterministic Time Engine & Undo',
    description:
      'Overlap-free segment resolution, DST-safe DailyProductivityRollup snapshots, per-project classification rule packs, and manual split/merge/undo.',
    tags: ['DST-Safe', 'Split/Merge', 'Rule Packs'],
    icon: Gauge,
  },
  {
    id: 'projects-milestones',
    category: 'journey',
    badge: 'PLANNING',
    title: 'Projects & Milestones',
    description:
      'Organize active repositories and desktop workspaces under unified projects with tracked milestones, technology stacks, and progress metrics.',
    tags: ['Milestones', 'Auto-Map', 'Progress'],
    icon: Kanban,
  },
  {
    id: 'journal-standup',
    category: 'journey',
    badge: 'DAILY HABITS',
    title: 'Developer Journal & Standup Digest',
    description:
      'Keep searchable daily technical notes and auto-generate ready-to-paste standup digests combining yesterday’s commits, PRs, and focus time.',
    tags: ['Markdown', 'Auto-Standup', 'Search'],
    icon: BookOpen,
  },
  {
    id: 'goals-achievements',
    category: 'journey',
    badge: 'MOTIVATION',
    title: 'Smart Goals & Uncapped Achievements',
    description:
      'Daily, weekly, and monthly targets aligned to your Working Schedule plus uncapped achievement totals and streak multipliers.',
    tags: ['Working Schedule', 'Multipliers', 'Streaks'],
    icon: Award,
  },
  {
    id: 'weekly-recap',
    category: 'wrapped',
    badge: 'WEEKLY',
    title: 'Timezone-Aware Weekly Recap',
    description:
      'Week-over-week commits, tracked productive hours, merged PRs, and focus sessions aligned to your timezone and weekStartsOn preference with Markdown copy.',
    tags: ['WoW Deltas', 'Markdown', 'Timezone-Safe'],
    icon: Flame,
  },
  {
    id: 'monthly-yearly-wrapped',
    category: 'wrapped',
    badge: 'WRAPPED',
    title: 'Monthly & Yearly Wrapped Story Decks',
    description:
      'Cinematic slide-by-slide engineering recaps with 1080×1920 PNG share card downloads and revocable, expiring public share links with masked private repos.',
    tags: ['1080p PNG', 'Masked Links', 'Story Deck'],
    icon: Trophy,
  },
  {
    id: 'ai-summaries',
    category: 'wrapped',
    badge: 'VERIFIED OPT-IN',
    title: 'Opt-In AI Summaries with Data Preview',
    description:
      'Inspect the exact sanitized aggregate JSON payload and SHA-256 hash before generating weekly recaps, standups, or retro insights ($0 local synthesizer or optional LLM).',
    tags: ['SHA-256 Preview', 'Local $0 Mode', 'Aggregate Only'],
    icon: Sparkles,
  },
  {
    id: 'snippets-vault',
    category: 'tools',
    badge: '100% OFFLINE',
    title: 'Snippets Vault',
    description:
      'Instant local-only code snippet library with language tags, search, and one-click copy — never leaves your browser.',
    tags: ['Local Only', 'Fast Search', 'Copy'],
    icon: ClipboardList,
  },
  {
    id: 'dev-toolbox',
    category: 'tools',
    badge: 'UTILITIES',
    title: 'Dev Toolbox',
    description:
      'Offline utilities for JSON formatting, JWT decoding, Base64 encoding, Unix timestamp conversion, UUID generation, and Web Crypto hashing.',
    tags: ['JSON / JWT', 'Base64', 'Web Crypto'],
    icon: Wrench,
  },
];

const SUITE_STATS = [
  { value: '4', label: 'Native Clients', detail: 'Web, Windows, MV3, VS Code' },
  { value: '5', label: 'Languages', detail: 'EN · FIL · 中文 · 日本語 · 한국어' },
  { value: '100%', label: 'Opt-In Telemetry', detail: 'Zero hidden background capture' },
  { value: 'AA', label: 'WCAG 2.1 Compliant', detail: 'Dark, Light & System themes' },
];

export default function FeaturesPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [activeCategory, setActiveCategory] = useState<FeatureCategory>('all');

  const filtered = useMemo(
    () =>
      activeCategory === 'all'
        ? FEATURE_CATALOG
        : FEATURE_CATALOG.filter((f) => f.category === activeCategory),
    [activeCategory],
  );

  return (
    <LandingShell>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-border/70 px-4 py-16 sm:px-6 sm:py-24">
        <MovingSquaresGrid squareSize={48} speed={0.22} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[120px]"
        />

        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
              <Layers className="h-3.5 w-3.5" />
              COMPLETE FEATURE DIRECTORY
            </span>
            <h1 className="font-mono text-3xl font-black tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Built for Every Stage of{' '}
              <span className="text-primary">Your Craft</span>
            </h1>
            <p className="mx-auto max-w-2xl font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
              GitHub velocity, DORA CI metrics, desktop &amp; IDE deep-work analytics, calendar
              focus windows, Wrapped stories, and offline dev utilities — unified in one suite.
            </p>
          </motion.div>

          {/* Key Metric Banner Strip */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {SUITE_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-border/80 bg-card/85 p-4 text-left backdrop-blur-md"
              >
                <p className="font-mono text-2xl font-black text-primary sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-foreground">{stat.label}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{stat.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Category Filter + Feature Bento Grid */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-10 flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-border/80 bg-card/80 p-1.5 backdrop-blur-md">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-no-btn-hover
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  'relative cursor-pointer rounded-xl px-4 py-2 font-mono text-xs font-semibold transition-colors',
                  active
                    ? 'text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="features-filter-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/30"
                  />
                ) : null}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <ScrollReveal
                key={feature.id}
                delay={(idx % 3) * 0.05}
                className="group flex flex-col justify-between rounded-3xl border border-border/80 bg-card/90 p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/35 bg-primary/12 text-primary transition-transform duration-300 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-border bg-elevated/70 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="mt-4 font-mono text-base font-bold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border/60 pt-4">
                  {feature.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Multilingual & Accessibility Spotlight Banner */}
        <ScrollReveal delay={0.08} className="mt-14">
          <div className="grid grid-cols-1 gap-6 rounded-3xl border border-border/80 bg-gradient-to-r from-card via-card to-primary/8 p-6 sm:p-8 md:grid-cols-12 md:items-center">
            <div className="space-y-2 md:col-span-7">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
                <Globe className="h-3.5 w-3.5" />
                GLOBAL &amp; ACCESSIBLE BY DEFAULT
              </p>
              <h2 className="font-mono text-xl font-bold text-foreground sm:text-2xl">
                5 Full Languages, Obsidian Ember Themes &amp; Keyboard Command Palette
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Switch effortlessly between English, Filipino, Simplified Chinese, Japanese, and
                Korean — with 100% automated translation parity, dark/light/system themes, and
                WCAG 2.1 AA contrast compliance.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 md:col-span-5 md:justify-end">
              {['English', 'Filipino', '简体中文', '日本語', '한국어', 'Ctrl + K Palette'].map(
                (chip) => (
                  <span
                    key={chip}
                    className="rounded-xl border border-border bg-elevated/70 px-3 py-1.5 font-mono text-xs font-semibold text-foreground"
                  >
                    {chip}
                  </span>
                ),
              )}
            </div>
          </div>
        </ScrollReveal>
      </section>

      <LandingNextPageBanner
        eyebrow="NEXT PAGE · PRIVACY ARCHITECTURE"
        title="Verify Every Privacy & Security Guarantee"
        description="Inspect our exact data inventory, AES-256-GCM versioned keyring, local redaction rules, and SHA-256 AI preview contract."
        nextHref="/privacy-architecture"
        nextLabel="Inspect Privacy"
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
