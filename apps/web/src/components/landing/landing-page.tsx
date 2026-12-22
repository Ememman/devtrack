'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Code2,
  Cpu,
  Flame,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  Github,
  Layers,
  Lock,
  Monitor,
  Rocket,
  ShieldCheck,
  Terminal,
  Timer,
  Wrench,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import {
  FocusMatrixArt,
  PrivacyBarsArt,
  VelocityMosaicArt,
} from './landing-art';

type ShowcaseTab = 'github' | 'desktop' | 'wrapped';

const SHOWCASE_TABS: Array<{
  id: ShowcaseTab;
  label: string;
  headline: string;
  cardTitle: string;
  cardSubtitle: string;
}> = [
  {
    id: 'github',
    label: 'GitHub',
    headline: '24/7 GitHub velocity, zero noise',
    cardTitle: 'Personal & Collab Sync',
    cardSubtitle:
      'Incremental REST + GraphQL sync for commits, pull requests, issues, and contribution graphs — strictly excluding org clutter.',
  },
  {
    id: 'desktop',
    label: 'Focus',
    headline: 'Offline-first desktop companion',
    cardTitle: 'Windows Tracker & Floating Timer',
    cardSubtitle:
      'Tracks foreground apps during your working schedule with a persistent Pomodoro PiP timer and allow-listed browser bridge.',
  },
  {
    id: 'wrapped',
    label: 'Wrapped',
    headline: 'Your engineering year in motion',
    cardTitle: 'Monthly & Yearly Wrapped',
    cardSubtitle:
      'Animated engineering stories, Focus Score trends, 1080×1920 PNG exports, and revocable share links with private repos masked.',
  },
];

const TECH_STACK = [
  'TypeScript',
  'Next.js 15',
  'React 19',
  'NestJS 11',
  'MongoDB Atlas',
  'Electron 35',
  'Chrome MV3',
  'GitHub GraphQL',
  'Tailwind CSS',
  'Python',
  'Go',
  'Rust',
];

const ECOSYSTEM_BADGES = [
  'GitHub GraphQL',
  'MongoDB Atlas',
  'Electron Companion',
  'Chrome / Edge MV3',
  'AES-256-GCM Keyring',
];

const CROSSHAIR_CARDS = [
  {
    icon: Layers,
    title: 'Developer Journey',
    description:
      'Projects, milestones, daily engineering journal, auto-standup digests, goals, and uncapped achievements.',
  },
  {
    icon: GitBranch,
    title: 'Dev Tools & Vault',
    description:
      '100% local offline Snippets Vault and Dev Toolbox for JSON, JWT, Base64, Unix timestamps, and Web Crypto.',
  },
  {
    icon: Rocket,
    title: 'Monthly & Yearly Wrapped',
    description:
      'Story-grade recaps with trend analytics, high-res share cards, and expiring read-only public links.',
  },
];

function CrosshairCard({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Layers;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex min-h-[280px] flex-col items-center justify-center border border-border/80 bg-card/55 p-8 text-center transition-colors hover:border-primary/45 hover:bg-card/85"
    >
      {/* Four architectural crosshair corners */}
      <span className="pointer-events-none absolute -top-2 -left-2 font-mono text-sm leading-none text-muted-foreground/70 transition-colors group-hover:text-primary">
        +
      </span>
      <span className="pointer-events-none absolute -top-2 -right-2 font-mono text-sm leading-none text-muted-foreground/70 transition-colors group-hover:text-primary">
        +
      </span>
      <span className="pointer-events-none absolute -bottom-2 -left-2 font-mono text-sm leading-none text-muted-foreground/70 transition-colors group-hover:text-primary">
        +
      </span>
      <span className="pointer-events-none absolute -bottom-2 -right-2 font-mono text-sm leading-none text-muted-foreground/70 transition-colors group-hover:text-primary">
        +
      </span>

      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-elevated/80 text-foreground transition-all duration-200 group-hover:border-primary/50 group-hover:bg-primary/15 group-hover:text-primary">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-semibold tracking-tight text-foreground">
        {title}
      </h3>
      <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
    </motion.div>
  );
}

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('github');

  // Quietly wake hosted Render API while visitor explores the landing page.
  useEffect(() => {
    void fetch('/api/v1/health/ping').catch(() => {});
  }, []);

  const currentShowcase =
    SHOWCASE_TABS.find((item) => item.id === activeTab) ?? SHOWCASE_TABS[0];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground selection:bg-primary/25 selection:text-foreground">
      {/* Sticky Top Navbar — Logo Left, Links Center, Auth Actions Upper Right */}
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 shrink-0">
              <DevTrackLogo variant="badge" animated />
            </div>
            <span className="text-base font-bold tracking-tight text-foreground">
              Dev<span className="text-primary">Track</span>
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-6 text-xs font-medium text-muted-foreground md:flex"
          >
            <a href="#workflow" className="transition-colors hover:text-foreground">
              {t('landing.navWorkflow')}
            </a>
            <a href="#features" className="transition-colors hover:text-foreground">
              {t('landing.navFeatures')}
            </a>
            <a href="#privacy" className="transition-colors hover:text-foreground">
              {t('landing.navPrivacy')}
            </a>
            <a href="#ecosystem" className="transition-colors hover:text-foreground">
              {t('landing.navEcosystem')}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/25 transition-opacity hover:opacity-90"
              >
                {t('landing.openDashboard')}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-lg border border-border bg-card/80 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-elevated"
                >
                  {t('landing.login')}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/30 transition-opacity hover:opacity-90"
                >
                  {t('landing.signUp')}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1 — Full-Viewport Dotted Matrix Hero */}
      <section className="relative flex min-h-[84vh] flex-col items-center justify-center overflow-hidden px-4 py-24 text-center sm:px-6">
        <div
          aria-hidden="true"
          className="devtrack-dot-matrix pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[360px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/12 blur-[130px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex max-w-5xl flex-col items-center"
        >
          <h1 className="font-mono text-4xl font-black tracking-[0.26em] text-foreground sm:text-6xl md:text-7xl lg:text-[84px]">
            DEV<span className="text-primary">TRACK</span>
          </h1>

          <p className="mt-5 font-mono text-xs font-medium tracking-[0.28em] text-muted-foreground sm:text-sm">
            {t('landing.heroTagline')}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="group inline-flex h-12 items-center gap-2 rounded-full border border-primary/70 bg-card/90 px-8 text-sm font-semibold text-foreground shadow-[0_0_32px_-8px_rgba(255,113,51,0.55)] transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              <span>{isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
            {!isAuthenticated ? (
              <Link
                href="/login"
                className="inline-flex h-12 items-center rounded-full border border-border bg-card/60 px-7 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/45 hover:text-foreground"
              >
                {t('landing.login')}
              </Link>
            ) : null}
          </div>
        </motion.div>
      </section>

      {/* SECTION 2 — Interactive Tabbed Showcase ("Track your craft |") */}
      <section
        id="workflow"
        className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mb-10 text-center">
          <h2 className="font-mono text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            {t('landing.showcaseHeading')}
            <span className="ml-1.5 inline-block h-8 w-0.5 animate-pulse bg-muted-foreground align-middle" />
          </h2>
        </div>

        {/* Sliding Tab Controls */}
        <div className="mx-auto mb-6 flex max-w-2xl items-center gap-2">
          {SHOWCASE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'relative cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm',
                  active
                    ? 'text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="landing-showcase-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-primary shadow-md shadow-primary/35"
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Framed Gradient Showcase Card */}
        <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-primary/35 bg-gradient-to-b from-card via-card to-primary/25 p-6 shadow-2xl sm:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentShowcase.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <h3 className="font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {currentShowcase.headline}
              </h3>

              <div className="rounded-2xl border border-border bg-background/95 p-5 shadow-xl sm:p-6">
                <p className="font-mono text-sm font-bold text-foreground">
                  {currentShowcase.cardTitle}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {currentShowcase.cardSubtitle}
                </p>

                {/* Interactive Preview Body per Tab */}
                <div className="mt-5 rounded-xl border border-border bg-card p-3.5 font-mono text-xs">
                  {activeTab === 'github' ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between rounded-lg bg-elevated px-3 py-2 text-foreground">
                        <span className="flex items-center gap-2">
                          <Github className="h-3.5 w-3.5 text-primary" />
                          devtrack-monorepo
                        </span>
                        <span className="text-[11px] text-primary">24/7 synced</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-primary/15 px-3 py-2 text-foreground">
                        <span className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-primary" />
                          Personal &amp; Collaborator Repos
                        </span>
                        <span className="text-[11px] text-muted-foreground">Active</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-muted-foreground">
                        <span className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-[color:var(--success)]" />
                          PR Cycle Time &amp; Commit Heatmap
                        </span>
                        <span className="text-[11px]">Enabled</span>
                      </div>
                    </div>
                  ) : activeTab === 'desktop' ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between rounded-lg bg-elevated px-3 py-2">
                        <span className="flex items-center gap-2 text-foreground">
                          <Timer className="h-3.5 w-3.5 text-primary" />
                          Deep Work · 25:00
                        </span>
                        <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          PiP OVERLAY
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-muted-foreground">
                        <span className="flex items-center gap-2">
                          <Monitor className="h-3.5 w-3.5 text-sky-400" />
                          VS Code · Local Offline Queue
                        </span>
                        <span className="text-[11px] text-[color:var(--success)]">Productive</span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-muted-foreground">
                        <span className="flex items-center gap-2">
                          <Lock className="h-3.5 w-3.5 text-amber-400" />
                          Password &amp; Banking Apps
                        </span>
                        <span className="text-[11px]">Redacted locally</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between rounded-lg bg-primary/15 px-3 py-2">
                        <span className="flex items-center gap-2 text-foreground">
                          <Flame className="h-3.5 w-3.5 text-primary" />
                          Focus Score · 92 / 100
                        </span>
                        <span className="text-[11px] text-primary">+14% MoM</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                          <p className="text-sm font-bold text-foreground">412</p>
                          <p className="text-[10px] text-muted-foreground">Commits</p>
                        </div>
                        <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                          <p className="text-sm font-bold text-foreground">28d</p>
                          <p className="text-[10px] text-muted-foreground">Streak</p>
                        </div>
                        <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                          <p className="text-sm font-bold text-foreground">TS</p>
                          <p className="text-[10px] text-muted-foreground">Top Lang</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <Link
                    href={isAuthenticated ? '/dashboard' : '/login'}
                    className="inline-flex items-center gap-1 font-mono text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
                  >
                    Try now <ArrowRight className="h-3 w-3" />
                  </Link>
                  <Link
                    href={isAuthenticated ? '/dashboard' : '/register'}
                    className="rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                  >
                    {isAuthenticated ? t('landing.openDashboard') : t('landing.signUp')}
                  </Link>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* SECTION 3 — Centered Narrative Statement */}
      <section className="mx-auto flex max-w-4xl flex-col items-center px-4 py-24 text-center sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.5 }}
          className="space-y-4"
        >
          <p className="text-3xl font-bold tracking-tight text-muted-foreground/60 sm:text-5xl">
            {t('landing.narrativeTop')}
          </p>
          <h2 className="bg-gradient-to-r from-primary via-orange-400 to-amber-300 bg-clip-text font-mono text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl">
            {t('landing.narrativeBottom')}
          </h2>
          <p className="mx-auto max-w-2xl pt-2 font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {t('landing.narrativeBody')}
          </p>
          <div className="pt-5">
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:opacity-95"
            >
              {t('landing.launchWorkspace')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* SECTION 4 — Infinite Tech Stack Marquee */}
      <section className="border-y border-border/60 py-16">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <h2 className="bg-gradient-to-r from-primary via-amber-400 to-sky-400 bg-clip-text font-mono text-2xl font-bold tracking-tight text-transparent sm:text-3xl">
            {t('landing.stackHeading')}
          </h2>
        </div>

        <div className="relative mt-10 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          <div className="devtrack-marquee-track gap-4">
            {[...TECH_STACK, ...TECH_STACK].map((tech, idx) => (
              <div
                key={`${tech}-${idx}`}
                className="flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-5 py-3 font-mono text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/45 hover:text-foreground"
              >
                <Code2 className="h-3.5 w-3.5 text-primary" />
                {tech}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 — Three Full-Bleed Color-Atmospheric Pillar Bands */}
      <div id="features">
        {/* Band 1: Warm Ember / Crimson Atmosphere — GitHub Velocity */}
        <section className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-[#2A0A08] via-[#1B0605] to-[#0D0506] px-4 py-24 text-white sm:px-6">
          <div className="mx-auto max-w-5xl space-y-12">
            <div className="space-y-4">
              <h2 className="font-mono text-3xl font-bold tracking-tight text-amber-300 sm:text-5xl">
                Build with Discipline
              </h2>
              <p className="max-w-2xl font-mono text-sm text-orange-300/90 sm:text-base">
                Connect your GitHub once — track every commit, pull request, review, and daily contribution automatically.
              </p>
              <div className="pt-2">
                <span className="inline-flex items-center gap-2 rounded-md border border-amber-400/40 bg-gradient-to-r from-amber-500/80 to-orange-700/80 px-4 py-2 font-mono text-[11px] font-bold tracking-widest text-white uppercase shadow-md">
                  <GitCommitHorizontal className="h-3.5 w-3.5" />
                  CONSISTENCY MATTERS
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-orange-500/20 bg-black/45 p-8 backdrop-blur-sm md:grid-cols-2 sm:p-12">
              <div className="space-y-3">
                <h3 className="font-mono text-xl font-bold text-white">
                  Incremental GitHub Sync
                </h3>
                <p className="font-mono text-xs leading-relaxed text-neutral-300 sm:text-sm">
                  Rate-limit aware REST &amp; GraphQL syncing with distributed MongoDB locks, webhook deduplication, and PR cycle-time metrics — strictly scoped to your personal and collaborator repos.
                </p>
              </div>
              <div className="flex justify-center md:justify-end">
                <VelocityMosaicArt />
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Deep Cobalt / Electric Cyan Atmosphere — Desktop & Focus */}
        <section className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-[#071535] via-[#061028] to-[#070B14] px-4 py-24 text-white sm:px-6">
          <div className="devtrack-dot-matrix pointer-events-none absolute inset-0 opacity-30" />
          <div className="relative mx-auto max-w-5xl space-y-12">
            <div className="space-y-4">
              <h2 className="font-mono text-3xl font-bold tracking-tight text-sky-400 sm:text-5xl">
                Focus with Clarity
              </h2>
              <p className="max-w-2xl font-mono text-sm text-sky-300/85 sm:text-base">
                Pair the Windows Electron Companion and Chrome/Edge MV3 extension for accurate deep-work time and Focus Score rollups.
              </p>
              <div className="pt-2">
                <span className="inline-flex items-center gap-2 rounded-md border border-sky-400/40 bg-sky-600/80 px-4 py-2 font-mono text-[11px] font-bold tracking-widest text-white uppercase shadow-md shadow-sky-500/25">
                  <Cpu className="h-3.5 w-3.5" />
                  OFFLINE-FIRST ENGINE
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-sky-400/20 bg-[#0B1D46]/80 p-8 backdrop-blur-sm md:grid-cols-2 sm:p-12">
              <div className="space-y-3">
                <h3 className="font-mono text-xl font-bold text-white">
                  Persistent Focus &amp; Queue Sync
                </h3>
                <p className="font-mono text-xs leading-relaxed text-sky-100/85 sm:text-sm">
                  Disk-backed offline queue with idempotent batch retries, DST-safe daily rollups, manual segment split/merge/undo, and floating timers that stay visible across tabs and apps.
                </p>
              </div>
              <div className="flex justify-center md:justify-end">
                <FocusMatrixArt />
              </div>
            </div>
          </div>
        </section>

        {/* Band 3: Midnight Violet Atmosphere — Privacy & Security */}
        <section
          id="privacy"
          className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-[#230B3F] via-[#170829] to-[#0A0812] px-4 py-24 text-white sm:px-6"
        >
          <div className="mx-auto max-w-5xl space-y-12">
            <div className="space-y-4">
              <h2 className="font-mono text-3xl font-bold tracking-tight text-violet-300 sm:text-5xl">
                Own Your Telemetry
              </h2>
              <p className="max-w-2xl font-mono text-sm text-violet-200/85 sm:text-base">
                Personal developer analytics — never employee surveillance. Every redaction rule runs locally before anything leaves your machine.
              </p>
              <div className="pt-2">
                <span className="inline-flex items-center gap-2 rounded-md border border-violet-400/40 bg-violet-950/80 px-4 py-2 font-mono text-[11px] font-bold tracking-widest text-violet-100 uppercase">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  PRIVACY BY DESIGN
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-violet-400/20 bg-[#2E0F54]/80 p-8 backdrop-blur-sm md:grid-cols-2 sm:p-12">
              <div className="space-y-3">
                <h3 className="font-mono text-xl font-bold text-white">
                  Zero-Surveillance Privacy Center
                </h3>
                <p className="font-mono text-xs leading-relaxed text-violet-100/85 sm:text-sm">
                  No source code, keystrokes, or screenshots ever recorded. Includes scrypt + TOTP 2FA, HttpOnly rotating refresh sessions, configurable raw-data retention, JSON/CSV export, and full cascade account deletion.
                </p>
              </div>
              <div className="flex justify-center md:justify-end">
                <PrivacyBarsArt />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 6 — Centered Architecture Highlight Card + Ecosystem Strip */}
      <section
        id="ecosystem"
        className="mx-auto max-w-6xl px-4 py-24 sm:px-6"
      >
        <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-2xl">
          <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-primary uppercase">
            SECURITY &amp; OWNERSHIP
          </p>
          <p className="mt-3 font-mono text-xs leading-relaxed text-muted-foreground">
            &ldquo;DevTrack combines GitHub GraphQL velocity, local-first desktop focus tracking, and story-grade Monthly/Yearly Wrapped in one open, privacy-respecting developer suite.&rdquo;
          </p>
          <div className="mt-5 flex items-center justify-between rounded-xl border border-border bg-elevated/70 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Terminal className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Local-First Monorepo
                </p>
                <p className="font-mono text-[10px] text-muted-foreground">
                  Web · API · Electron · MV3
                </p>
              </div>
            </div>
            <GitPullRequest className="h-4 w-4 text-primary" />
          </div>
        </div>

        <p className="mt-14 text-center font-mono text-xs text-muted-foreground">
          Built on a modern, verifiable full-stack architecture
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {ECOSYSTEM_BADGES.map((badge) => (
            <span
              key={badge}
              className="font-mono text-sm font-bold tracking-tight text-muted-foreground/80 transition-colors hover:text-foreground"
            >
              {badge}
            </span>
          ))}
        </div>
      </section>

      {/* SECTION 7 — Three Crosshair-Corner Feature Cards */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {CROSSHAIR_CARDS.map((card) => (
            <CrosshairCard key={card.title} {...card} />
          ))}
        </div>
      </section>

      {/* SECTION 8 — Overhead Volumetric Spotlight Finale CTA */}
      <section className="relative overflow-hidden px-4 py-32 text-center sm:px-6">
        {/* Horizontal light bar + downward spotlight cone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-14 left-1/2 flex -translate-x-1/2 flex-col items-center"
        >
          <div className="h-[3px] w-64 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_24px_4px_rgba(255,113,51,0.75)] sm:w-80" />
          <div className="h-52 w-[420px] -translate-y-1 bg-gradient-to-b from-primary/35 via-primary/10 to-transparent [clip-path:polygon(22%_0%,78%_0%,100%_100%,0%_100%)] blur-xl sm:w-[560px]" />
        </div>

        <div className="relative z-10 mx-auto max-w-2xl pt-20">
          <div className="inline-flex items-center gap-2 font-mono text-xl font-semibold text-foreground sm:text-2xl">
            <Wrench className="h-5 w-5 text-primary" />
            <span>Ship with</span>
            <span className="font-bold text-primary">DevTrack</span>
          </div>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-2 font-mono text-base text-muted-foreground sm:text-xl">
            <Zap className="h-4 w-4 text-primary" />
            <span>{t('landing.finaleHeadline')}</span>
          </p>

          <div className="mt-9">
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-primary/70 bg-card/90 px-8 text-sm font-semibold text-foreground shadow-[0_0_30px_-8px_rgba(255,113,51,0.6)] transition-all hover:bg-primary hover:text-primary-foreground"
            >
              {isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 9 — 4-Column Structured Footer */}
      <footer className="border-t border-border/70 bg-card/40 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 shrink-0">
                  <DevTrackLogo variant="badge" />
                </div>
                <span className="font-mono text-lg font-bold tracking-tight text-foreground">
                  Dev<span className="text-primary">Track</span>
                </span>
              </div>
              <p className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
                {t('landing.footerTagline')}
              </p>
              <div className="flex items-center gap-3 text-muted-foreground">
                <a
                  href="https://github.com/Ememman/devtrack"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="DevTrack on GitHub"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card transition-colors hover:border-primary/50 hover:text-primary"
                >
                  <Github className="h-4 w-4" />
                </a>
              </div>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <p className="font-semibold tracking-wider text-primary uppercase">
                Platform
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/dashboard" className="hover:text-foreground">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/activity" className="hover:text-foreground">
                    Activity Timeline
                  </Link>
                </li>
                <li>
                  <Link href="/productivity" className="hover:text-foreground">
                    Productivity Analytics
                  </Link>
                </li>
                <li>
                  <Link href="/focus-sessions" className="hover:text-foreground">
                    Focus Sessions
                  </Link>
                </li>
                <li>
                  <Link href="/wrapped/monthly" className="hover:text-foreground">
                    Monthly Wrapped
                  </Link>
                </li>
                <li>
                  <Link href="/wrapped/yearly" className="hover:text-foreground">
                    Yearly Wrapped
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <p className="font-semibold tracking-wider text-primary uppercase">
                Ecosystem
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/repositories" className="hover:text-foreground">
                    GitHub Sync
                  </Link>
                </li>
                <li>
                  <Link href="/standup" className="hover:text-foreground">
                    Standup &amp; Digest
                  </Link>
                </li>
                <li>
                  <Link href="/snippets" className="hover:text-foreground">
                    Snippets Vault
                  </Link>
                </li>
                <li>
                  <Link href="/toolbox" className="hover:text-foreground">
                    Dev Toolbox
                  </Link>
                </li>
                <li>
                  <Link href="/achievements" className="hover:text-foreground">
                    Achievements
                  </Link>
                </li>
                <li>
                  <Link href="/settings" className="hover:text-foreground">
                    Settings &amp; Companion
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <p className="font-semibold tracking-wider text-primary uppercase">
                Access &amp; Legal
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/login" className="hover:text-foreground">
                    {t('landing.login')}
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-foreground">
                    {t('landing.signUp')}
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-foreground">
                    Privacy Center
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="hover:text-foreground">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-foreground">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 border-t border-border/70 pt-6 text-center font-mono text-[11px] text-muted-foreground">
            © Copyright 2026, DevTrack — Personal Developer Journey &amp; Productivity Analytics.
          </div>
        </div>
      </footer>
    </div>
  );
}
