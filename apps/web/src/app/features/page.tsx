'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  Award,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Code2,
  Flame,
  FolderGit2,
  Gauge,
  GitPullRequest,
  Inbox,
  Kanban,
  Rocket,
  Sparkles,
  Timer,
  Trophy,
  Wrench,
} from 'lucide-react';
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
  title: string;
  summary: string;
  tag: string;
  icon: typeof Activity;
}

const CATEGORIES: Array<{ id: FeatureCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'github', label: 'GitHub & CI' },
  { id: 'focus', label: 'Focus & Time' },
  { id: 'journey', label: 'Journey' },
  { id: 'wrapped', label: 'Wrapped & AI' },
  { id: 'tools', label: 'Dev Tools' },
];

const FEATURE_INDEX: FeatureEntry[] = [
  {
    id: 'inbox',
    category: 'github',
    title: 'Attention Inbox',
    summary: 'Failing CI, pending reviews, and stale PRs ranked in one triage view.',
    tag: 'Triage',
    icon: Inbox,
  },
  {
    id: 'ci-dora',
    category: 'github',
    title: 'CI & DORA Metrics',
    summary: 'Pass rate, median CI duration, deploy frequency, CFR, and MTTR.',
    tag: 'DORA',
    icon: Rocket,
  },
  {
    id: 'personal-sync',
    category: 'github',
    title: 'Personal Repo Sync',
    summary: '24/7 GraphQL & REST sync excluding noisy organization repositories.',
    tag: 'No Org Noise',
    icon: FolderGit2,
  },
  {
    id: 'pr-velocity',
    category: 'github',
    title: 'PR Velocity & Heatmap',
    summary: 'Multi-year contribution heatmaps, merge rates, and commit-size bands.',
    tag: 'Velocity',
    icon: GitPullRequest,
  },
  {
    id: 'vscode',
    category: 'focus',
    title: 'VS Code Extension',
    summary: 'Opt-in workspace basename, languageId, and Git branch time.',
    tag: 'Opt-In IDE',
    icon: Code2,
  },
  {
    id: 'calendar',
    category: 'focus',
    title: 'Calendar Deep Work',
    summary: 'Read-only .ics meeting load measured against ≥90m focus blocks.',
    tag: '.ics Sync',
    icon: CalendarClock,
  },
  {
    id: 'overlays',
    category: 'focus',
    title: 'Floating Focus Overlays',
    summary: 'Synchronized Pomodoro timers in-app, Picture-in-Picture, and Electron.',
    tag: 'PiP + Tray',
    icon: Timer,
  },
  {
    id: 'time-engine',
    category: 'focus',
    title: 'Time Correction & Rules',
    summary: 'DST-safe rollups, per-project classification packs, split, merge & undo.',
    tag: 'DST-Safe',
    icon: Gauge,
  },
  {
    id: 'projects',
    category: 'journey',
    title: 'Projects & Milestones',
    summary: 'Group repositories and workspaces with milestones and stack tracking.',
    tag: 'Planning',
    icon: Kanban,
  },
  {
    id: 'journal',
    category: 'journey',
    title: 'Journal & Auto-Standup',
    summary: 'Daily engineering notes paired with one-click standup digests.',
    tag: 'Standup',
    icon: BookOpen,
  },
  {
    id: 'goals',
    category: 'journey',
    title: 'Goals & Achievements',
    summary: 'Working-schedule targets and uncapped multiplier achievement totals.',
    tag: 'Streaks',
    icon: Award,
  },
  {
    id: 'weekly',
    category: 'wrapped',
    title: 'Weekly Recap',
    summary: 'Timezone-aware week-over-week commits, focus hours & Markdown export.',
    tag: 'WoW Deltas',
    icon: Flame,
  },
  {
    id: 'wrapped',
    category: 'wrapped',
    title: 'Monthly & Yearly Wrapped',
    summary: 'Animated story decks, 1080×1920 PNG cards, and masked share links.',
    tag: '1080p PNG',
    icon: Trophy,
  },
  {
    id: 'ai',
    category: 'wrapped',
    title: 'Opt-In AI Summaries',
    summary: 'SHA-256 preview-locked aggregate recaps with $0 local synthesis.',
    tag: 'Verified AI',
    icon: Sparkles,
  },
  {
    id: 'snippets',
    category: 'tools',
    title: 'Snippets Vault',
    summary: '100% offline browser snippet library with fast search and copy.',
    tag: 'Offline',
    icon: ClipboardList,
  },
  {
    id: 'toolbox',
    category: 'tools',
    title: 'Dev Toolbox',
    summary: 'Offline JSON, JWT, Base64, Unix timestamp, UUID, and Web Crypto tools.',
    tag: 'Utilities',
    icon: Wrench,
  },
];

function CapabilityDissolveCard({
  item,
  pinned,
  onTogglePin,
}: {
  item: FeatureEntry;
  pinned: boolean;
  onTogglePin: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const Icon = item.icon;
  const isOpen = hovered || pinned || focused;

  return (
    <motion.button
      type="button"
      data-no-btn-hover
      aria-expanded={isOpen}
      aria-label={`${item.title} — ${item.summary}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={onTogglePin}
      whileHover={prefersReducedMotion ? undefined : { y: -4 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'group relative flex min-h-[188px] w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-5 text-left transition-shadow duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-[200px]',
        isOpen
          ? 'shadow-[0_18px_38px_-14px_rgba(204,65,11,0.22),0_4px_12px_-4px_rgba(20,23,31,0.08)] dark:shadow-[0_22px_46px_-12px_rgba(0,0,0,0.75)]'
          : 'shadow-[0_6px_18px_-12px_rgba(20,23,31,0.12)] dark:shadow-none',
      )}
    >
      {/* FRONT LAYER — Clean Centered Icon Only (dissolves gently back on hover/click) */}
      <motion.span
        aria-hidden={isOpen}
        animate={
          isOpen
            ? {
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 0.78,
                y: prefersReducedMotion ? 0 : -10,
              }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex items-center justify-center text-foreground/85"
      >
        <Icon className="h-9 w-9 stroke-[1.75]" />
      </motion.span>

      {/* DISSOLVE BACKDROP — Dual-Theme Obsidian Ember Dot-Matrix Curtain */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: isOpen ? 1 : 0,
          scale: isOpen ? 1 : prefersReducedMotion ? 1 : 1.05,
        }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          'pointer-events-none absolute inset-0 z-10',
          'bg-[linear-gradient(180deg,rgba(204,65,11,0.2)_0%,rgba(255,233,218,0.92)_46%,rgba(255,252,249,0.98)_100%)]',
          'dark:bg-[linear-gradient(180deg,rgba(235,84,26,0.88)_0%,rgba(142,36,10,0.85)_44%,rgba(15,17,22,0.98)_100%)]',
          'shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] dark:shadow-[inset_0_1px_0_rgba(255,205,175,0.24)]',
        )}
      >
        {/* Light-mode ember dot-matrix */}
        <span
          className="absolute inset-0 opacity-70 dark:hidden"
          style={{
            backgroundImage:
              'radial-gradient(rgba(204, 65, 11, 0.28) 1px, transparent 1px)',
            backgroundSize: '6px 6px',
          }}
        />
        {/* Dark-mode luminous ember dot-matrix */}
        <span
          className="absolute inset-0 hidden opacity-65 dark:block"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255, 224, 200, 0.4) 1px, transparent 1px)',
            backgroundSize: '6px 6px',
          }}
        />
      </motion.span>

      {/* CHOREOGRAPHED FOREGROUND REVEAL — Staggered Tag, Title & Description */}
      <AnimatePresence>
        {isOpen ? (
          <motion.span
            key="revealed-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 z-20 flex flex-col justify-between p-5"
          >
            {/* 1. Tag badge glides in first */}
            <motion.span
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.26, delay: 0.03, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CC410B]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#A63206] uppercase dark:bg-black/35 dark:text-[#FFD6C2]">
                <Icon className="h-3 w-3 shrink-0" />
                <span>{item.tag}</span>
              </span>
            </motion.span>

            {/* 2 & 3. Title sweeps up cleanly, followed by description */}
            <span className="block space-y-1.5">
              <span className="block overflow-hidden">
                <motion.span
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.28, delay: 0.07, ease: [0.22, 1, 0.36, 1] }}
                  className="block font-mono text-base leading-tight font-bold text-[#14171F] dark:text-white"
                >
                  {item.title}
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.3, delay: 0.13, ease: [0.22, 1, 0.36, 1] }}
                  className="block text-xs leading-relaxed text-[#374151] dark:text-white/85"
                >
                  {item.summary}
                </motion.span>
              </span>
            </span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </motion.button>
  );
}

export default function FeaturesPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [activeCategory, setActiveCategory] = useState<FeatureCategory>('all');
  const [revealedCardId, setRevealedCardId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      activeCategory === 'all'
        ? FEATURE_INDEX
        : FEATURE_INDEX.filter((f) => f.category === activeCategory),
    [activeCategory],
  );

  return (
    <LandingShell>
      {/* Full-Viewport Editorial Hero */}
      <section className="relative flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center overflow-hidden border-b border-border/70 px-4 py-14 text-center sm:min-h-[calc(100svh-4rem)] sm:px-6 sm:py-20">
        <MovingSquaresGrid squareSize={46} speed={0.26} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[320px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[120px] sm:h-[400px] sm:w-[760px] sm:blur-[150px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto max-w-5xl space-y-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 font-mono text-[11px] font-semibold tracking-[0.2em] text-primary uppercase">
            FEATURES
          </span>
          <h1 className="font-mono text-3xl font-black leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            Everything you need to{' '}
            <span className="text-primary">measure real craft.</span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
            Focused tools for GitHub velocity, deep work, and reflection — zero surveillance, zero
            bloat.
          </p>

          <div className="mx-auto grid max-w-md grid-cols-2 gap-2.5 pt-3 font-mono text-xs text-muted-foreground sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-6 sm:gap-y-2 sm:text-sm">
            <span><strong className="text-foreground">4</strong> Native Clients</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span><strong className="text-foreground">5</strong> Languages</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span><strong className="text-foreground">100%</strong> Opt-In Telemetry</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span><strong className="text-foreground">AA</strong> WCAG 2.1</span>
          </div>
        </motion.div>
      </section>

      {/* Signature 12-Column Asymmetric Visual Bento Showcase */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Bento 1 (7 cols): Attention Inbox & DORA CI */}
          <ScrollReveal className="flex flex-col justify-between rounded-3xl border border-border/80 bg-card/90 p-6 shadow-xl lg:col-span-7">
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-primary uppercase">
                GITHUB &amp; DORA CI
              </span>
              <h2 className="font-mono text-xl font-bold text-foreground">
                Attention Inbox &amp; Live CI Health
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Prioritize broken builds, waiting reviews, and deployment velocity in one glance.
              </p>
            </div>

            <div className="mt-6 space-y-2.5 rounded-2xl border border-border/80 bg-background/70 p-3.5 font-mono text-xs sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 text-foreground">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--danger)]" />
                  <span className="truncate">devtrack #194 · CI failed on e2e-a11y</span>
                </span>
                <span className="shrink-0 text-[10px] font-bold text-primary">Failing CI</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 text-foreground">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <span className="truncate">devtrack #191 · Review requested</span>
                </span>
                <span className="shrink-0 text-[10px] text-muted-foreground">2d old</span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-border/60 pt-3">
                <div>
                  <p className="text-[10px] text-muted-foreground">PASS RATE</p>
                  <p className="text-sm font-bold text-foreground">98.4%</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">DEPLOYS</p>
                  <p className="text-sm font-bold text-primary">6.4/wk</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">MTTR</p>
                  <p className="text-sm font-bold text-foreground">1.1h</p>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Bento 2 (5 cols): Calendar Deep Work */}
          <ScrollReveal
            delay={0.05}
            className="flex flex-col justify-between rounded-3xl border border-border/80 bg-card/90 p-6 shadow-xl lg:col-span-5"
          >
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-primary uppercase">
                CALENDAR DEEP WORK
              </span>
              <h2 className="font-mono text-xl font-bold text-foreground">
                Protect Your Maker Blocks
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Read-only .ics sync merges overlapping meetings and counts ≥90m focus windows.
              </p>
            </div>

            <div className="mt-6 space-y-3 rounded-2xl border border-border/80 bg-background/70 p-4 font-mono text-xs">
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>09:00</span>
                <span>12:00</span>
                <span>15:00</span>
                <span>18:00</span>
              </div>
              <div className="flex h-6 gap-1 overflow-hidden rounded-lg">
                <div className="w-[14%] rounded bg-[color:var(--warning)]/80" title="Standup" />
                <div className="w-[34%] rounded bg-primary/85" title="Deep Work 160m" />
                <div className="w-[16%] rounded bg-[color:var(--warning)]/80" title="Sync" />
                <div className="w-[36%] rounded bg-primary/85" title="Deep Work 180m" />
              </div>
              <div className="flex items-center justify-between pt-1 text-[11px]">
                <span className="text-muted-foreground">2 blocks ≥90m</span>
                <span className="font-bold text-primary">5.6h uninterrupted</span>
              </div>
            </div>
          </ScrollReveal>

          {/* Bento 3 (5 cols): Weekly Recap & Wrapped */}
          <ScrollReveal
            delay={0.08}
            className="flex flex-col justify-between rounded-3xl border border-primary/35 bg-gradient-to-br from-card via-card to-primary/12 p-6 shadow-xl lg:col-span-5"
          >
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-primary uppercase">
                WRAPPED &amp; WEEKLY RECAP
              </span>
              <h2 className="font-mono text-xl font-bold text-foreground">
                Your Year in Motion
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Export crisp 1080×1920 PNG cards or expiring links with private repos masked.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-primary/35 bg-background/80 p-4 font-mono">
              <div className="flex items-center justify-between text-[10px] text-primary">
                <span className="font-bold">DECEMBER WRAPPED</span>
                <span>28d STREAK</span>
              </div>
              <p className="mt-2 text-2xl font-black text-foreground">412 Commits</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Top Stack: TypeScript · 68.4h Deep Work
              </p>
            </div>
          </ScrollReveal>

          {/* Bento 4 (7 cols): VS Code + Opt-In AI Summaries */}
          <ScrollReveal
            delay={0.1}
            className="flex flex-col justify-between rounded-3xl border border-border/80 bg-card/90 p-6 shadow-xl lg:col-span-7"
          >
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-primary uppercase">
                VS CODE &amp; VERIFIED AI
              </span>
              <h2 className="font-mono text-xl font-bold text-foreground">
                Zero-Code IDE Telemetry &amp; Preview-Locked AI
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Track language and branch metadata only, and review the exact SHA-256 JSON payload
                before generating any summary.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 font-mono text-xs">
              <div className="rounded-2xl border border-border/80 bg-background/70 p-4">
                <p className="text-[10px] font-bold text-primary">VS CODE HEARTBEAT</p>
                <p className="mt-2 text-foreground">workspace: &quot;devtrack&quot;</p>
                <p className="text-muted-foreground">lang: &quot;typescript&quot; · branch: &quot;main&quot;</p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-background/70 p-4">
                <p className="text-[10px] font-bold text-primary">AI SUMMARY LOCK</p>
                <p className="mt-2 text-foreground">SHA-256: 9f8a4c…e71b</p>
                <p className="text-muted-foreground">Local $0 mode · repos masked</p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Clean Filterable Capability Index */}
      <section className="border-t border-border/70 bg-card/30 px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-col items-center justify-between gap-4 text-center sm:mb-10 sm:flex-row sm:text-left">
            <div>
              <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
                CAPABILITY INDEX
              </p>
              <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground">
                Browse by Category
              </h2>
            </div>

            <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-border/80 bg-card/90 p-1">
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-no-btn-hover
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      'relative cursor-pointer rounded-xl px-3 py-1.5 font-mono text-[11px] font-semibold whitespace-nowrap transition-colors sm:px-3.5 sm:text-xs',
                      active
                        ? 'text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="features-filter-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                      />
                    ) : null}
                    <span className="relative z-10">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((item) => (
              <CapabilityDissolveCard
                key={item.id}
                item={item}
                pinned={revealedCardId === item.id}
                onTogglePin={() =>
                  setRevealedCardId((prev) => (prev === item.id ? null : item.id))
                }
              />
            ))}
          </div>
        </div>
      </section>

      <LandingNextPageBanner
        eyebrow="NEXT · PRIVACY"
        title="Test Our Privacy Engine Live"
        description="Toggle local redaction and repository masking yourself to inspect the exact bytes DevTrack stores."
        nextHref="/privacy-architecture"
        nextLabel="Inspect Privacy"
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
