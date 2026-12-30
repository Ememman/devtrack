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
import { ScrollReveal, ScrollStage } from '@/components/landing/landing-interactive-sections';
import { LandingNextPageBanner, LandingShell } from '@/components/landing/landing-shell';
import { MovingSquaresGrid } from '@/components/landing/moving-squares-grid';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

type FeatureCategory = 'all' | 'github' | 'focus' | 'journey' | 'wrapped' | 'tools';

interface FeatureEntry {
  id: string;
  category: Exclude<FeatureCategory, 'all'>;
  titleKey: string;
  summaryKey: string;
  tagKey: string;
  icon: typeof Activity;
}

const CATEGORIES: Array<{ id: FeatureCategory; labelKey: string }> = [
  { id: 'all', labelKey: 'pages.inbox.filterAll' },
  { id: 'github', labelKey: 'featuresPage.categories.github' },
  { id: 'focus', labelKey: 'featuresPage.categories.focus' },
  { id: 'journey', labelKey: 'nav.groups.journey' },
  { id: 'wrapped', labelKey: 'featuresPage.categories.wrapped' },
  { id: 'tools', labelKey: 'nav.groups.devtools' },
];

const FEATURE_INDEX: FeatureEntry[] = [
  {
    id: 'inbox',
    category: 'github',
    titleKey: 'nav.items.inbox',
    summaryKey: 'featuresPage.index.inbox.summary',
    tagKey: 'featuresPage.index.inbox.tag',
    icon: Inbox,
  },
  {
    id: 'ci-dora',
    category: 'github',
    titleKey: 'featuresPage.index.ciDora.title',
    summaryKey: 'featuresPage.index.ciDora.summary',
    tagKey: 'featuresPage.index.ciDora.tag',
    icon: Rocket,
  },
  {
    id: 'personal-sync',
    category: 'github',
    titleKey: 'featuresPage.index.personalSync.title',
    summaryKey: 'featuresPage.index.personalSync.summary',
    tagKey: 'featuresPage.index.personalSync.tag',
    icon: FolderGit2,
  },
  {
    id: 'pr-velocity',
    category: 'github',
    titleKey: 'featuresPage.index.prVelocity.title',
    summaryKey: 'featuresPage.index.prVelocity.summary',
    tagKey: 'featuresPage.index.prVelocity.tag',
    icon: GitPullRequest,
  },
  {
    id: 'vscode',
    category: 'focus',
    titleKey: 'featuresPage.index.vscode.title',
    summaryKey: 'featuresPage.index.vscode.summary',
    tagKey: 'featuresPage.index.vscode.tag',
    icon: Code2,
  },
  {
    id: 'calendar',
    category: 'focus',
    titleKey: 'featuresPage.index.calendar.title',
    summaryKey: 'featuresPage.index.calendar.summary',
    tagKey: 'featuresPage.index.calendar.tag',
    icon: CalendarClock,
  },
  {
    id: 'overlays',
    category: 'focus',
    titleKey: 'featuresPage.index.overlays.title',
    summaryKey: 'featuresPage.index.overlays.summary',
    tagKey: 'featuresPage.index.overlays.tag',
    icon: Timer,
  },
  {
    id: 'time-engine',
    category: 'focus',
    titleKey: 'featuresPage.index.timeEngine.title',
    summaryKey: 'featuresPage.index.timeEngine.summary',
    tagKey: 'featuresPage.index.timeEngine.tag',
    icon: Gauge,
  },
  {
    id: 'projects',
    category: 'journey',
    titleKey: 'pages.projects.title',
    summaryKey: 'featuresPage.index.projects.summary',
    tagKey: 'featuresPage.index.projects.tag',
    icon: Kanban,
  },
  {
    id: 'journal',
    category: 'journey',
    titleKey: 'featuresPage.index.journal.title',
    summaryKey: 'featuresPage.index.journal.summary',
    tagKey: 'featuresPage.index.journal.tag',
    icon: BookOpen,
  },
  {
    id: 'goals',
    category: 'journey',
    titleKey: 'featuresPage.index.goals.title',
    summaryKey: 'featuresPage.index.goals.summary',
    tagKey: 'featuresPage.index.goals.tag',
    icon: Award,
  },
  {
    id: 'weekly',
    category: 'wrapped',
    titleKey: 'nav.items.weeklyRecap',
    summaryKey: 'featuresPage.index.weekly.summary',
    tagKey: 'featuresPage.index.weekly.tag',
    icon: Flame,
  },
  {
    id: 'wrapped',
    category: 'wrapped',
    titleKey: 'featuresPage.index.wrapped.title',
    summaryKey: 'featuresPage.index.wrapped.summary',
    tagKey: 'featuresPage.index.wrapped.tag',
    icon: Trophy,
  },
  {
    id: 'ai',
    category: 'wrapped',
    titleKey: 'pages.aiSummaries.title',
    summaryKey: 'featuresPage.index.ai.summary',
    tagKey: 'featuresPage.index.ai.tag',
    icon: Sparkles,
  },
  {
    id: 'snippets',
    category: 'tools',
    titleKey: 'nav.items.snippets',
    summaryKey: 'featuresPage.index.snippets.summary',
    tagKey: 'featuresPage.index.snippets.tag',
    icon: ClipboardList,
  },
  {
    id: 'toolbox',
    category: 'tools',
    titleKey: 'nav.items.toolbox',
    summaryKey: 'featuresPage.index.toolbox.summary',
    tagKey: 'featuresPage.index.toolbox.tag',
    icon: Wrench,
  },
];

const SHOWCASE_PILLARS = [
  {
    id: 'inbox-ci',
    step: '01',
    eyebrowKey: 'featuresPage.pillars.inboxCi.eyebrow',
    titleKey: 'featuresPage.pillars.inboxCi.title',
    descriptionKey: 'featuresPage.pillars.inboxCi.description',
    icon: Inbox,
  },
  {
    id: 'calendar',
    step: '02',
    eyebrowKey: 'featuresPage.pillars.calendar.eyebrow',
    titleKey: 'featuresPage.pillars.calendar.title',
    descriptionKey: 'featuresPage.pillars.calendar.description',
    icon: CalendarClock,
  },
  {
    id: 'wrapped',
    step: '03',
    eyebrowKey: 'featuresPage.pillars.wrapped.eyebrow',
    titleKey: 'featuresPage.pillars.wrapped.title',
    descriptionKey: 'featuresPage.pillars.wrapped.description',
    icon: Trophy,
  },
  {
    id: 'vscode-ai',
    step: '04',
    eyebrowKey: 'featuresPage.pillars.vscodeAi.eyebrow',
    titleKey: 'featuresPage.pillars.vscodeAi.title',
    descriptionKey: 'featuresPage.pillars.vscodeAi.description',
    icon: Code2,
  },
] as const;

function CapabilityDissolveCard({
  item,
  pinned,
  onTogglePin,
}: {
  item: FeatureEntry;
  pinned: boolean;
  onTogglePin: () => void;
}) {
  const { t } = useI18n();
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const Icon = item.icon;
  const isOpen = hovered || pinned || focused;
  const itemTitle = t(item.titleKey);
  const itemSummary = t(item.summaryKey);

  return (
    <motion.button
      type="button"
      data-no-btn-hover
      aria-expanded={isOpen}
      aria-label={`${itemTitle} — ${itemSummary}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={onTogglePin}
      whileHover={prefersReducedMotion ? undefined : { y: -4 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'group relative flex min-h-[188px] w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-5 text-left transition-shadow duration-350 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-[200px]',
        isOpen
          ? 'shadow-[0_18px_38px_-14px_rgba(204,65,11,0.22),0_4px_12px_-4px_rgba(20,23,31,0.08)] dark:shadow-[0_22px_46px_-12px_rgba(0,0,0,0.75)]'
          : 'shadow-[0_6px_18px_-12px_rgba(20,23,31,0.12)] dark:shadow-none',
      )}
    >
      {/* FRONT LAYER — Clean Centered Icon Only (smooth dissolve out & graceful return) */}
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
        transition={{
          duration: isOpen ? 0.28 : 0.36,
          delay: isOpen ? 0 : 0.08,
          ease: [0.22, 1, 0.36, 1],
        }}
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
          scale: isOpen ? 1 : prefersReducedMotion ? 1 : 1.06,
        }}
        transition={{
          duration: isOpen ? 0.38 : 0.32,
          ease: [0.22, 1, 0.36, 1],
        }}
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

      {/* CHOREOGRAPHED FOREGROUND REVEAL — Smooth Entrance & Exit */}
      <AnimatePresence>
        {isOpen ? (
          <motion.span
            key="revealed-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 z-20 flex flex-col justify-between p-5"
          >
            {/* 1. Tag badge glides smoothly in & out */}
            <motion.span
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.95 }}
              transition={{ duration: 0.32, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CC410B]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#A63206] uppercase dark:bg-black/35 dark:text-[#FFD6C2]">
                <Icon className="h-3 w-3 shrink-0" />
                <span>{t(item.tagKey)}</span>
              </span>
            </motion.span>

            {/* 2 & 3. Title & description sweep smoothly in and recede smoothly out */}
            <span className="block space-y-1.5">
              <span className="block overflow-hidden">
                <motion.span
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                  transition={{ duration: 0.34, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="block font-mono text-base leading-tight font-bold text-[#14171F] dark:text-white"
                >
                  {itemTitle}
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  transition={{ duration: 0.36, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="block text-xs leading-relaxed text-[#374151] dark:text-white/85"
                >
                  {itemSummary}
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
  const prefersReducedMotion = useReducedMotion();
  const [activePillar, setActivePillar] = useState(0);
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
      <ScrollStage variant="hero">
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
            {t('featuresPage.hero.badge')}
          </span>
          <h1 className="font-mono text-3xl font-black leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            {t('featuresPage.hero.titleLead')}{' '}
            <span className="text-primary">{t('featuresPage.hero.titleAccent')}</span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
            {t('featuresPage.hero.subtitle')}
          </p>

          <div className="mx-auto grid max-w-md grid-cols-2 gap-2.5 pt-3 font-mono text-xs text-muted-foreground sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-6 sm:gap-y-2 sm:text-sm">
            <span><strong className="text-foreground">4</strong> {t('featuresPage.hero.statClients')}</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span><strong className="text-foreground">5</strong> {t('featuresPage.hero.statLanguages')}</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span><strong className="text-foreground">100%</strong> {t('featuresPage.hero.statTelemetry')}</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span><strong className="text-foreground">AA</strong> {t('featuresPage.hero.statWcag')}</span>
          </div>
        </motion.div>
      </section>
      </ScrollStage>

      {/* Editorial Split Feature Showcase (Vertical Indicator Rail + Framed Live Visual Canvas) */}
      <ScrollStage>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <ScrollReveal className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Clean Vertical Editorial List with Sliding Active Rail */}
          <div className="space-y-2 lg:col-span-5">
            {SHOWCASE_PILLARS.map((pillar, idx) => {
              const isActive = activePillar === idx;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  data-no-btn-hover
                  aria-current={isActive ? 'true' : undefined}
                  onMouseEnter={() => setActivePillar(idx)}
                  onFocus={() => setActivePillar(idx)}
                  onClick={() => setActivePillar(idx)}
                  className={cn(
                    'group relative block w-full cursor-pointer py-4 text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none sm:py-5',
                    isActive ? 'pl-6 opacity-100' : 'pl-3 opacity-50 hover:opacity-85',
                  )}
                >
                  {/* Sliding Obsidian Ember vertical indicator line */}
                  {isActive ? (
                    <motion.span
                      layoutId="features-editorial-rail"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-y-3.5 left-0 w-[3px] rounded-full bg-primary shadow-[0_0_16px_rgba(204,65,11,0.45)] dark:shadow-[0_0_18px_rgba(255,113,51,0.7)]"
                    />
                  ) : null}

                  <span className="block font-mono text-[10px] font-bold tracking-[0.2em] text-primary uppercase">
                    {pillar.step} · {t(pillar.eyebrowKey)}
                  </span>
                  <span className="mt-1.5 block font-mono text-lg leading-snug font-black tracking-tight text-foreground sm:text-xl">
                    {t(pillar.titleKey)}
                  </span>
                  <span className="mt-2 block max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {t(pillar.descriptionKey)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Column: Tall Framed Live Visual Showcase Canvas */}
          <div className="min-w-0 lg:col-span-7">
            <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[28px] border border-border/90 bg-card/95 p-5 shadow-[0_24px_60px_-24px_rgba(20,23,31,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl dark:border-white/[0.1] dark:bg-[#12151C]/95 dark:shadow-[0_28px_72px_-20px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(255,255,255,0.08)] sm:min-h-[440px] sm:p-8">
              {/* Subtle top Obsidian Ember ambient illumination */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-52 w-80 -translate-x-1/2 rounded-full bg-primary/14 blur-3xl dark:bg-primary/20"
              />

              {/* Showcase Window Top Chrome */}
              <div className="relative z-10 flex items-center justify-between gap-2 border-b border-border/70 pb-4 font-mono text-[11px]">
                <span className="inline-flex items-center gap-2 font-bold text-foreground">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  <span>{t(SHOWCASE_PILLARS[activePillar].eyebrowKey)}</span>
                </span>
                <span className="text-muted-foreground">
                  {SHOWCASE_PILLARS[activePillar].step} / 04
                </span>
              </div>

              {/* Smooth Entrance & Exit Animated Feature Preview Stage */}
              <div className="relative z-10 my-6 flex-1">
                <AnimatePresence mode="wait">
                  {activePillar === 0 ? (
                    <motion.div
                      key="pillar-inbox-ci"
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.98 }}
                      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-4 font-mono text-xs"
                    >
                      <div className="space-y-2.5">
                        {[
                          {
                            titleKey: 'featuresPage.showcase.ciRow1Title',
                            badgeKey: 'pages.inbox.failingCi',
                            dot: 'bg-[color:var(--danger)]',
                            badgeClass: 'bg-[color:var(--danger)]/14 text-[color:var(--danger)]',
                          },
                          {
                            titleKey: 'featuresPage.showcase.ciRow2Title',
                            badgeKey: 'featuresPage.showcase.ciRow2Badge',
                            dot: 'bg-primary',
                            badgeClass: 'bg-primary/14 text-primary',
                          },
                          {
                            titleKey: 'featuresPage.showcase.ciRow3Title',
                            badgeKey: 'featuresPage.showcase.ciRow3Badge',
                            dot: 'bg-[color:var(--warning)]',
                            badgeClass: 'bg-elevated text-muted-foreground',
                          },
                        ].map((row) => (
                          <div
                            key={row.titleKey}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-border/80 bg-background/80 px-3.5 py-3"
                          >
                            <span className="flex min-w-0 items-center gap-2.5 text-foreground">
                              <span className={cn('h-2 w-2 shrink-0 rounded-full', row.dot)} />
                              <span className="truncate">{t(row.titleKey)}</span>
                            </span>
                            <span
                              className={cn(
                                'shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                                row.badgeClass,
                              )}
                            >
                              {t(row.badgeKey)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
                        {[
                          { labelKey: 'featuresPage.showcase.kpiPassRate', value: '98.4%', accent: false },
                          { labelKey: 'featuresPage.showcase.kpiDeploys', value: t('featuresPage.showcase.kpiDeploysValue'), accent: true },
                          { labelKey: 'featuresPage.showcase.kpiMttr', value: '1.1h', accent: false },
                          { labelKey: 'featuresPage.showcase.kpiCfr', value: '0.8%', accent: false },
                        ].map((kpi) => (
                          <div
                            key={kpi.labelKey}
                            className="rounded-2xl border border-border/80 bg-elevated/55 p-3"
                          >
                            <p className="text-[9px] text-muted-foreground">{t(kpi.labelKey)}</p>
                            <p
                              className={cn(
                                'mt-1 text-base font-black',
                                kpi.accent ? 'text-primary' : 'text-foreground',
                              )}
                            >
                              {kpi.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ) : activePillar === 1 ? (
                    <motion.div
                      key="pillar-calendar"
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.98 }}
                      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-4 font-mono text-xs"
                    >
                      <div className="rounded-2xl border border-border/80 bg-background/80 p-4 sm:p-5">
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>09:00</span>
                          <span>12:00</span>
                          <span>15:00</span>
                          <span>18:00</span>
                        </div>
                        <div className="mt-3 flex h-10 gap-1.5 overflow-hidden rounded-xl">
                          <div className="flex w-[14%] items-center justify-center rounded-lg bg-[color:var(--warning)]/80 text-[9px] font-bold text-white">
                            {t('featuresPage.showcase.calMeet')}
                          </div>
                          <div className="flex w-[35%] items-center justify-center rounded-lg bg-primary text-[10px] font-bold text-white">
                            {t('featuresPage.showcase.calDeepWork160')}
                          </div>
                          <div className="flex w-[15%] items-center justify-center rounded-lg bg-[color:var(--warning)]/80 text-[9px] font-bold text-white">
                            {t('featuresPage.showcase.calSync')}
                          </div>
                          <div className="flex w-[36%] items-center justify-center rounded-lg bg-primary text-[10px] font-bold text-white">
                            {t('featuresPage.showcase.calDeepWork180')}
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="text-muted-foreground">
                            {t('featuresPage.showcase.calMergedNote')}
                          </span>
                          <span className="font-bold text-primary">
                            {t('featuresPage.showcase.calUninterrupted')}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-primary/30 bg-primary/8 p-4">
                          <p className="text-[10px] text-muted-foreground">
                            {t('featuresPage.showcase.calMakerBlocksLabel')}
                          </p>
                          <p className="mt-1 text-2xl font-black text-primary">
                            {t('featuresPage.showcase.calMakerBlocksValue')}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-border/80 bg-elevated/55 p-4">
                          <p className="text-[10px] text-muted-foreground">
                            {t('featuresPage.showcase.calMeetingLoadLabel')}
                          </p>
                          <p className="mt-1 text-2xl font-black text-foreground">1.4h / 8h</p>
                        </div>
                      </div>
                    </motion.div>
                  ) : activePillar === 2 ? (
                    <motion.div
                      key="pillar-wrapped"
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.98 }}
                      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-4 font-mono text-xs"
                    >
                      <div className="rounded-2xl border border-primary/35 bg-gradient-to-br from-primary/14 via-background/85 to-background/95 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-primary">
                          <span>{t('featuresPage.showcase.wrappedTitle')}</span>
                          <span className="rounded-full bg-primary/15 px-2.5 py-0.5">
                            {t('featuresPage.showcase.wrappedStreak')}
                          </span>
                        </div>
                        <p className="mt-3 text-3xl font-black text-foreground sm:text-4xl">
                          {t('featuresPage.showcase.wrappedCommits')}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t('featuresPage.showcase.wrappedMeta')}
                        </p>

                        <div className="mt-5 space-y-2">
                          {[
                            { name: 'TypeScript', pct: 64 },
                            { name: 'Python', pct: 22 },
                            { name: 'Go', pct: 14 },
                          ].map((lang) => (
                            <div key={lang.name} className="space-y-1">
                              <div className="flex justify-between text-[10px]">
                                <span className="text-foreground">{lang.name}</span>
                                <span className="text-muted-foreground">{lang.pct}%</span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
                                <div
                                  className="h-full rounded-full bg-primary"
                                  style={{ width: `${lang.pct}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-elevated/55 px-4 py-3 text-[11px]">
                        <span className="text-foreground">{t('featuresPage.showcase.wrappedExport')}</span>
                        <span className="font-semibold text-primary">
                          {t('featuresPage.showcase.wrappedMasked')}
                        </span>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="pillar-vscode-ai"
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.98 }}
                      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-3.5 font-mono text-xs"
                    >
                      <div className="rounded-2xl border border-border/80 bg-background/80 p-4">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-primary">
                            {t('featuresPage.showcase.vscodeHeader')}
                          </span>
                          <span className="text-muted-foreground">
                            {t('featuresPage.showcase.vscodeZeroCode')}
                          </span>
                        </div>
                        <div className="mt-3 space-y-1 text-foreground">
                          <p>workspace: &quot;devtrack&quot;</p>
                          <p className="text-muted-foreground">
                            languageId: &quot;typescript&quot; · branch: &quot;main&quot;
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-primary/35 bg-primary/8 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                          <span className="font-bold text-primary">
                            {t('featuresPage.showcase.aiHeader')}
                          </span>
                          <span className="rounded-full bg-primary/15 px-2 py-0.5 font-semibold text-primary">
                            SHA-256: 9f8a4c…e71b
                          </span>
                        </div>
                        <p className="mt-3 leading-relaxed text-foreground">
                          {t('featuresPage.showcase.aiDescription')}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Bottom Step Dots + Next Action */}
              <div className="relative z-10 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
                <div className="flex items-center gap-1.5">
                  {SHOWCASE_PILLARS.map((pillar, idx) => (
                    <button
                      key={pillar.id}
                      type="button"
                      data-no-btn-hover
                      aria-label={t('featuresPage.showcase.viewPillarAria', {
                        title: t(pillar.titleKey),
                      })}
                      onClick={() => setActivePillar(idx)}
                      className={cn(
                        'h-2 cursor-pointer rounded-full transition-all duration-300',
                        activePillar === idx
                          ? 'w-7 bg-primary'
                          : 'w-2 bg-border hover:bg-muted-foreground/50',
                      )}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  data-no-btn-hover
                  onClick={() =>
                    setActivePillar((prev) => (prev + 1) % SHOWCASE_PILLARS.length)
                  }
                  className="cursor-pointer font-mono text-[11px] font-semibold text-primary hover:underline"
                >
                  {t('featuresPage.showcase.nextHighlight')}
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
      </ScrollStage>

      {/* Clean Filterable Capability Index */}
      <ScrollStage>
      <section className="border-t border-border/70 bg-card/30 px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-col items-center justify-between gap-4 text-center sm:mb-10 sm:flex-row sm:text-left">
            <div>
              <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
                {t('featuresPage.indexSection.eyebrow')}
              </p>
              <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground">
                {t('featuresPage.indexSection.heading')}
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
                    <span className="relative z-10">{t(cat.labelKey)}</span>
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
      </ScrollStage>

      <LandingNextPageBanner
        eyebrow={t('featuresPage.nextBanner.eyebrow')}
        title={t('featuresPage.nextBanner.title')}
        description={t('featuresPage.nextBanner.description')}
        nextHref="/privacy-architecture"
        nextLabel={t('featuresPage.nextBanner.nextLabel')}
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
