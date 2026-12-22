'use client';

import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  Cpu,
  Flame,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  Github,
  Layers,
  Lock,
  Menu,
  Monitor,
  RefreshCw,
  Rocket,
  Search,
  ShieldCheck,
  Terminal,
  Timer,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import {
  AvatarGroupHover,
  CardStackHover,
  ConfettiBurst,
  CraftCheckbox,
  CraftLikeButton,
  DissolveClearInput,
  DropdownMorph,
  ErrorShake,
  GooeyPlusReveal,
  IconSwap,
  LearnMoreHover,
  NumberPopIn,
  OrganicShimmer,
  ShimmerText,
  SkeletonReveal,
  SuccessCheck,
  TextReveal,
  TextStateSwap,
  Tilt3DCard,
} from '@/components/ui/craft-transitions';
import { useAuth } from '@/hooks/use-auth';
import { generateMultiavatarDataUri } from '@/lib/avatar';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import {
  FocusMatrixArt,
  PrivacyBarsArt,
  VelocityMosaicArt,
} from './landing-art';
import { MovingSquaresGrid } from './moving-squares-grid';
import { TECH_STACK_ITEMS } from './tech-icons';
import { TypewriterHeading } from './typewriter-heading';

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

const DEMO_REPOS = [
  { name: 'devtrack-monorepo', status: '24/7 synced' },
  { name: 'obsidian-ember-ui', status: 'Personal' },
  { name: 'next-edge-starter', status: 'Collaborator' },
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
  delay = 0,
}: {
  icon: typeof Layers;
  title: string;
  description: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
      className="h-full"
    >
      <Tilt3DCard maxTilt={5}>
        <div className="group relative flex h-full min-h-[280px] flex-col items-center justify-center border border-border/80 bg-card/60 p-8 text-center transition-colors hover:border-primary/50 hover:bg-card/90">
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

          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-elevated/80 text-foreground transition-all duration-200 group-hover:scale-105 group-hover:border-primary/50 group-hover:bg-primary/15 group-hover:text-primary">
            <Icon className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold tracking-tight text-foreground">
            {title}
          </h3>
          <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </Tilt3DCard>
    </motion.div>
  );
}

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const toast = useToast();

  // Header scroll & interactive nav state
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });
  const [scrolled, setScrolled] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive showcase & 20 high-craft transitions state
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('github');
  const [repoFilter, setRepoFilter] = useState('');
  const [filterShakeKey, setFilterShakeKey] = useState(0);
  const [simulatingSync, setSimulatingSync] = useState(false);
  const [syncRuns, setSyncRuns] = useState(0);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [excludeOrgs, setExcludeOrgs] = useState(true);
  const [localRedaction, setLocalRedaction] = useState(true);
  const [maskPrivateRepos, setMaskPrivateRepos] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(128);

  // Quietly wake hosted Render API while visitor explores the landing page.
  useEffect(() => {
    void fetch('/api/v1/health/ping').catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = useMemo(
    () => [
      { id: 'workflow', href: '#workflow', label: t('landing.navWorkflow') },
      { id: 'features', href: '#features', label: t('landing.navFeatures') },
      { id: 'privacy', href: '#privacy', label: t('landing.navPrivacy') },
      { id: 'ecosystem', href: '#ecosystem', label: t('landing.navEcosystem') },
    ],
    [t],
  );

  // 5 rotating typewriter phrases for "Track your craft"
  const typewriterPhrases = useMemo(
    () => [
      t('landing.showcaseHeading'),
      'Ship with momentum',
      'Own your focus time',
      'Measure real velocity',
      'Wrap your dev story',
    ],
    [t],
  );

  const showcaseAvatars = useMemo(
    () => [
      { id: 'a1', name: 'Ememman', src: generateMultiavatarDataUri('Ememman') },
      { id: 'a2', name: 'Core Dev', src: generateMultiavatarDataUri('DevTrackCore') },
      { id: 'a3', name: 'Focus Mode', src: generateMultiavatarDataUri('ObsidianEmber') },
      { id: 'a4', name: 'Open Source', src: generateMultiavatarDataUri('ShipDaily') },
    ],
    [],
  );

  const filteredDemoRepos = useMemo(() => {
    const q = repoFilter.trim().toLowerCase();
    if (!q) return DEMO_REPOS;
    return DEMO_REPOS.filter((r) => r.name.toLowerCase().includes(q));
  }, [repoFilter]);

  useEffect(() => {
    if (repoFilter.trim().length > 0 && filteredDemoRepos.length === 0) {
      setFilterShakeKey((k) => k + 1);
    }
  }, [repoFilter, filteredDemoRepos.length]);

  const handleSimulateSync = () => {
    if (simulatingSync) return;
    setSimulatingSync(true);
    window.setTimeout(() => {
      setSimulatingSync(false);
      setSyncRuns((n) => n + 1);
      setConfettiTrigger((c) => c + 1);
      toast.success(
        'Sync preview complete',
        'Incremental commits, PR cycle time & Focus Score refreshed.',
        2800,
      );
    }, 750);
  };

  const handleToggleLike = () => {
    setLiked((prev) => {
      const next = !prev;
      setLikeCount((c) => (next ? c + 1 : c - 1));
      if (next) {
        setConfettiTrigger((n) => n + 1);
        toast.info('Thanks for the support!', 'Star DevTrack on GitHub anytime.', 2400);
      }
      return next;
    });
  };

  const currentShowcase =
    SHOWCASE_TABS.find((item) => item.id === activeTab) ?? SHOWCASE_TABS[0];

  const scrollToSection = (selector: string) => {
    if (selector === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.querySelector(selector);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground selection:bg-primary/25 selection:text-foreground">
      {/* Confetti Burst Overlay (Craft #4) */}
      <ConfettiBurst trigger={confettiTrigger} />

      {/* Enhanced Floating Glassmorphic Header Navbar with Scroll Progress */}
      <header className="sticky top-0 z-50 w-full">
        {/* Top Ember Scroll Progress Hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="h-[2px] w-full origin-left bg-gradient-to-r from-primary via-orange-400 to-amber-300"
        />

        <div
          className={cn(
            'mx-auto transition-all duration-300',
            scrolled ? 'max-w-7xl px-3 pt-2.5 sm:px-6' : 'max-w-full px-0 pt-0',
          )}
        >
          <div
            className={cn(
              'mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 transition-all duration-300 sm:px-6 lg:px-8',
              scrolled
                ? 'rounded-2xl border border-primary/25 bg-card/85 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.65)] backdrop-blur-xl'
                : 'border-b border-border/70 bg-background/80 backdrop-blur-xl',
            )}
          >
            {/* Brand Left */}
            <Link
              href="/"
              className="group flex items-center gap-2.5 focus-visible:outline-none"
            >
              <div className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:scale-105">
                <DevTrackLogo variant="badge" animated />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold leading-none tracking-tight text-foreground">
                  Dev<span className="text-primary">Track</span>
                </span>
                <span className="mt-0.5 hidden font-mono text-[9px] tracking-[0.18em] text-muted-foreground uppercase sm:block">
                  v1.0 · Obsidian Ember
                </span>
              </div>
            </Link>

            {/* Center Sliding-Pill Navigation Links */}
            <nav
              aria-label="Landing navigation"
              onMouseLeave={() => setHoveredNav(null)}
              className="hidden items-center gap-1 rounded-full border border-border/70 bg-elevated/45 p-1 md:flex"
            >
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  onMouseEnter={() => setHoveredNav(item.id)}
                  className="relative rounded-full px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {hoveredNav === item.id ? (
                    <motion.span
                      layoutId="landing-nav-hover"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-primary/15 ring-1 ring-primary/35"
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </a>
              ))}
            </nav>

            {/* Upper Right Controls: Language, Theme, Log in, Sign up */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <LanguageSwitcher />
              <ThemeToggle />

              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="group inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-primary/85 px-3.5 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/30 transition-all hover:opacity-95"
                >
                  <span>{t('landing.openDashboard')}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hidden h-9 items-center rounded-xl border border-border bg-card/85 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-elevated sm:inline-flex"
                  >
                    {t('landing.login')}
                  </Link>
                  <Link
                    href="/register"
                    className="group inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-primary/85 px-3.5 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/35 transition-all hover:opacity-95"
                  >
                    <span>{t('landing.signUp')}</span>
                    <ArrowRight className="hidden h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 sm:inline" />
                  </Link>
                </>
              )}

              {/* Mobile Morphing Menu Button (Craft #6 & #16) */}
              <div className="relative md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={mobileMenuOpen}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-elevated/60 text-foreground transition-colors hover:border-primary/50"
                >
                  <IconSwap iconKey={mobileMenuOpen ? 'close' : 'menu'}>
                    {mobileMenuOpen ? (
                      <X className="h-4 w-4 text-primary" />
                    ) : (
                      <Menu className="h-4 w-4" />
                    )}
                  </IconSwap>
                </button>

                <DropdownMorph
                  open={mobileMenuOpen}
                  className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-border bg-card p-2 shadow-2xl"
                >
                  <div className="space-y-1">
                    {navItems.map((item) => (
                      <a
                        key={item.id}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block rounded-xl px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-elevated hover:text-primary"
                      >
                        {item.label}
                      </a>
                    ))}
                    {!isAuthenticated ? (
                      <Link
                        href="/login"
                        onClick={() => setMobileMenuOpen(false)}
                        className="mt-1 block rounded-xl border border-border bg-elevated/50 px-3 py-2 text-center text-xs font-semibold text-foreground hover:border-primary/50"
                      >
                        {t('landing.login')}
                      </Link>
                    ) : null}
                  </div>
                </DropdownMorph>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* SECTION 1 — Full-Viewport Hero with Diagonal Moving Squares Grid + Hover Block Highlight */}
      <section className="relative flex min-h-[84vh] flex-col items-center justify-center overflow-hidden px-4 py-24 text-center sm:px-6">
        <MovingSquaresGrid squareSize={46} speed={0.28} />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[360px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[135px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex max-w-5xl flex-col items-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/35 bg-card/75 px-3.5 py-1 font-mono text-[11px] font-medium text-muted-foreground backdrop-blur-md"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
            <span>Personal Developer Analytics · Local-First</span>
          </motion.div>

          {/* TextReveal (Craft #13) + ShimmerText (Craft #14) */}
          <TextReveal>
            <h1 className="font-mono text-4xl font-black tracking-[0.26em] text-foreground sm:text-6xl md:text-7xl lg:text-[84px]">
              DEV<ShimmerText>TRACK</ShimmerText>
            </h1>
          </TextReveal>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="mt-5 font-mono text-xs font-medium tracking-[0.28em] text-muted-foreground sm:text-sm"
          >
            {t('landing.heroTagline')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.28 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="group inline-flex h-12 items-center gap-2 rounded-full border border-primary/70 bg-card/90 px-8 text-sm font-semibold text-foreground shadow-[0_0_34px_-8px_rgba(255,113,51,0.58)] backdrop-blur-md transition-all hover:scale-[1.02] hover:border-primary hover:bg-primary hover:text-primary-foreground active:scale-[0.98]"
            >
              <span>{isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
            {!isAuthenticated ? (
              <Link
                href="/login"
                className="inline-flex h-12 items-center rounded-full border border-border bg-card/70 px-7 text-sm font-medium text-muted-foreground backdrop-blur-md transition-colors hover:border-primary/45 hover:text-foreground"
              >
                {t('landing.login')}
              </Link>
            ) : null}
          </motion.div>
        </motion.div>
      </section>

      {/* SECTION 2 — 5-Phrase Typewriter + Interactive High-Craft Showcase */}
      <section
        id="workflow"
        className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 sm:py-24"
      >
        <div className="mb-10 text-center">
          <TypewriterHeading phrases={typewriterPhrases} />
        </div>

        {/* Sliding Tab Controls + Simulate Sync (Craft #3, #6, #12, #15) */}
        <div className="mx-auto mb-6 flex max-w-2xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card/75 p-1">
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

          <button
            type="button"
            onClick={handleSimulateSync}
            disabled={simulatingSync}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-card/85 px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-60"
          >
            <IconSwap iconKey={simulatingSync ? 'spinning' : 'idle'}>
              <RefreshCw
                className={cn('h-3.5 w-3.5 text-primary', simulatingSync && 'animate-spin')}
              />
            </IconSwap>
            <TextStateSwap stateKey={simulatingSync ? 'syncing' : `synced-${syncRuns}`}>
              {simulatingSync
                ? 'Syncing preview...'
                : syncRuns > 0
                  ? `Synced ×${syncRuns}`
                  : 'Test Live Sync'}
            </TextStateSwap>
          </button>
        </div>

        {/* Framed 3D Tilt Showcase Card (Craft #1) */}
        <div className="mx-auto max-w-2xl">
          <Tilt3DCard maxTilt={3.5}>
            <div className="overflow-hidden rounded-3xl border border-primary/35 bg-gradient-to-b from-card via-card to-primary/25 p-6 shadow-2xl sm:p-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentShowcase.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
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

                    {/* SkeletonReveal + OrganicShimmer (Craft #12 & #15) */}
                    <div className="mt-5">
                      <SkeletonReveal
                        loading={simulatingSync}
                        skeleton={
                          <div className="space-y-2.5 rounded-xl border border-border bg-card p-3.5">
                            <OrganicShimmer className="h-9 w-full" />
                            <OrganicShimmer className="h-9 w-5/6" />
                            <OrganicShimmer className="h-9 w-4/6" />
                          </div>
                        }
                      >
                        <div className="rounded-xl border border-border bg-card p-3.5 font-mono text-xs">
                          {activeTab === 'github' ? (
                            <div className="space-y-2.5">
                              {/* DissolveClearInput + ErrorShake (Craft #10 & #11) */}
                              <ErrorShake shakeKey={filterShakeKey}>
                                <DissolveClearInput
                                  value={repoFilter}
                                  onChange={setRepoFilter}
                                  placeholder="Filter synced repos..."
                                  leadingIcon={<Search className="h-3.5 w-3.5" />}
                                />
                              </ErrorShake>

                              {filteredDemoRepos.length === 0 ? (
                                <p className="py-2 text-center text-[11px] text-muted-foreground">
                                  No matching personal repo — org repos stay excluded.
                                </p>
                              ) : (
                                filteredDemoRepos.map((repo) => (
                                  <div
                                    key={repo.name}
                                    className="flex items-center justify-between rounded-lg bg-elevated/80 px-3 py-2 text-foreground"
                                  >
                                    <span className="flex items-center gap-2">
                                      <SuccessCheck size={15} />
                                      <span>{repo.name}</span>
                                    </span>
                                    <span className="text-[11px] text-primary">
                                      {repo.status}
                                    </span>
                                  </div>
                                ))
                              )}

                              <div className="pt-1">
                                <CraftCheckbox
                                  checked={excludeOrgs}
                                  onChange={setExcludeOrgs}
                                  label="Exclude organization repos automatically"
                                />
                              </div>
                            </div>
                          ) : activeTab === 'desktop' ? (
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between rounded-lg bg-elevated px-3 py-2">
                                <span className="flex items-center gap-2 text-foreground">
                                  <Timer className="h-3.5 w-3.5 text-primary" />
                                  Deep Work · <NumberPopIn value={25 + syncRuns} />:00
                                </span>
                                <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                  PiP OVERLAY
                                </span>
                              </div>
                              <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-muted-foreground">
                                <span className="flex items-center gap-2">
                                  <Monitor className="h-3.5 w-3.5 text-sky-400" />
                                  VS Code · Offline Queue Ready
                                </span>
                                <SuccessCheck size={15} />
                              </div>
                              <div className="pt-1">
                                <CraftCheckbox
                                  checked={localRedaction}
                                  onChange={setLocalRedaction}
                                  label="Redact password managers & banking titles locally"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between rounded-lg bg-primary/15 px-3 py-2">
                                <span className="flex items-center gap-2 text-foreground">
                                  <Flame className="h-3.5 w-3.5 text-primary" />
                                  Focus Score ·{' '}
                                  <NumberPopIn value={Math.min(100, 92 + syncRuns)} /> / 100
                                </span>
                                <span className="text-[11px] text-primary">+14% MoM</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                                  <p className="text-sm font-bold text-foreground">
                                    <NumberPopIn value={412 + syncRuns * 3} />
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">Commits</p>
                                </div>
                                <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                                  <p className="text-sm font-bold text-foreground">
                                    <NumberPopIn value={`${28 + syncRuns}d`} />
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">Streak</p>
                                </div>
                                <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                                  <p className="text-sm font-bold text-foreground">TS</p>
                                  <p className="text-[10px] text-muted-foreground">Top Lang</p>
                                </div>
                              </div>
                              <CraftCheckbox
                                checked={maskPrivateRepos}
                                onChange={setMaskPrivateRepos}
                                label="Mask private repo names on public share links"
                              />
                            </div>
                          )}
                        </div>
                      </SkeletonReveal>
                    </div>

                    <div className="mt-5 flex items-center justify-between">
                      <Link href={isAuthenticated ? '/dashboard' : '/login'}>
                        <LearnMoreHover>Try now</LearnMoreHover>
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
          </Tilt3DCard>
        </div>
      </section>

      {/* SECTION 3 — Centered Narrative Statement */}
      <section className="mx-auto flex max-w-4xl flex-col items-center px-4 py-24 text-center sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.55 }}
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
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.02] hover:opacity-95 active:scale-[0.98]"
            >
              <span>{t('landing.launchWorkspace')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* SECTION 4 — Infinite Tech Stack Marquee with Authentic Language & Framework SVG Icons */}
      <section className="border-y border-border/60 py-16">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.45 }}
            className="bg-gradient-to-r from-primary via-amber-400 to-sky-400 bg-clip-text font-mono text-2xl font-bold tracking-tight text-transparent sm:text-3xl"
          >
            {t('landing.stackHeading')}
          </motion.h2>
        </div>

        <div className="relative mt-10 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <div className="devtrack-marquee-track gap-4">
            {[...TECH_STACK_ITEMS, ...TECH_STACK_ITEMS].map((tech, idx) => (
              <div
                key={`${tech.id}-${idx}`}
                className="group flex items-center gap-2.5 rounded-xl border border-border/80 bg-card/75 px-4 py-2.5 font-mono text-xs font-semibold text-muted-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card hover:text-foreground hover:shadow-md"
              >
                <span className="shrink-0 transition-transform duration-200 group-hover:scale-110">
                  {tech.icon}
                </span>
                <span>{tech.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 — Three Full-Bleed Color-Atmospheric Pillar Bands */}
      <div id="features">
        {/* Band 1: Warm Ember Atmosphere — GitHub Velocity */}
        <section className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-[#2A0A08] via-[#1B0605] to-[#0D0506] px-4 py-24 text-white sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-5xl space-y-12"
          >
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
              <div className="space-y-4">
                <h3 className="font-mono text-xl font-bold text-white">
                  Incremental GitHub Sync
                </h3>
                <p className="font-mono text-xs leading-relaxed text-neutral-300 sm:text-sm">
                  Rate-limit aware REST &amp; GraphQL syncing with distributed MongoDB locks, webhook deduplication, and PR cycle-time metrics — strictly scoped to your personal and collaborator repos.
                </p>
                <Link href="/register" className="inline-block pt-1">
                  <LearnMoreHover className="text-amber-300">
                    Connect GitHub
                  </LearnMoreHover>
                </Link>
              </div>
              <div className="flex justify-center md:justify-end">
                <Tilt3DCard maxTilt={6}>
                  <VelocityMosaicArt />
                </Tilt3DCard>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Band 2: Deep Cobalt Atmosphere — Desktop & Focus */}
        <section className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-[#071535] via-[#061028] to-[#070B14] px-4 py-24 text-white sm:px-6">
          <div className="devtrack-dot-matrix pointer-events-none absolute inset-0 opacity-30" />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="relative mx-auto max-w-5xl space-y-12"
          >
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
              <div className="space-y-4">
                <h3 className="font-mono text-xl font-bold text-white">
                  Persistent Focus &amp; Queue Sync
                </h3>
                <p className="font-mono text-xs leading-relaxed text-sky-100/85 sm:text-sm">
                  Disk-backed offline queue with idempotent batch retries, DST-safe daily rollups, manual segment split/merge/undo, and floating timers that stay visible across tabs and apps.
                </p>
                <Link href="/register" className="inline-block pt-1">
                  <LearnMoreHover className="text-sky-300">
                    Explore Focus Timer
                  </LearnMoreHover>
                </Link>
              </div>
              <div className="flex justify-center md:justify-end">
                <Tilt3DCard maxTilt={6}>
                  <FocusMatrixArt />
                </Tilt3DCard>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Band 3: Midnight Violet Atmosphere — Privacy & Security */}
        <section
          id="privacy"
          className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-[#230B3F] via-[#170829] to-[#0A0812] px-4 py-24 text-white sm:px-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-5xl space-y-12"
          >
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
              <div className="space-y-4">
                <h3 className="font-mono text-xl font-bold text-white">
                  Zero-Surveillance Privacy Center
                </h3>
                <p className="font-mono text-xs leading-relaxed text-violet-100/85 sm:text-sm">
                  No source code, keystrokes, or screenshots ever recorded. Includes scrypt + TOTP 2FA, HttpOnly rotating refresh sessions, configurable raw-data retention, JSON/CSV export, and full cascade account deletion.
                </p>
                <Link href="/privacy-policy" className="inline-block pt-1">
                  <LearnMoreHover className="text-violet-300">
                    Read Privacy Policy
                  </LearnMoreHover>
                </Link>
              </div>
              <div className="flex justify-center md:justify-end">
                <Tilt3DCard maxTilt={6}>
                  <PrivacyBarsArt />
                </Tilt3DCard>
              </div>
            </div>
          </motion.div>
        </section>
      </div>

      {/* SECTION 6 — Architecture Highlight Card with AvatarGroupHover, CardStackHover & Like Button */}
      <section
        id="ecosystem"
        className="mx-auto max-w-6xl px-4 py-24 sm:px-6"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-md overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-primary uppercase">
              SECURITY &amp; OWNERSHIP
            </p>
            {/* CraftLikeButton (Craft #18) */}
            <CraftLikeButton
              liked={liked}
              count={likeCount}
              onToggle={handleToggleLike}
              label="Appreciate DevTrack"
            />
          </div>

          <p className="mt-3 font-mono text-xs leading-relaxed text-muted-foreground">
            &ldquo;DevTrack combines GitHub GraphQL velocity, local-first desktop focus tracking, and story-grade Monthly/Yearly Wrapped in one open, privacy-respecting developer suite.&rdquo;
          </p>

          {/* Interactive CardStackHover (Craft #9) */}
          <div className="mt-6">
            <CardStackHover
              cards={[
                {
                  id: 'stack-1',
                  content: (
                    <div className="flex h-full items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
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
                  ),
                },
                {
                  id: 'stack-2',
                  content: (
                    <div className="flex h-full items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                          <Lock className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-foreground">
                            AES-256-GCM + TOTP 2FA
                          </p>
                          <p className="font-mono text-[10px] text-muted-foreground">
                            Rotating HttpOnly Refresh Cookies
                          </p>
                        </div>
                      </div>
                      <ShieldCheck className="h-4 w-4 text-sky-400" />
                    </div>
                  ),
                },
                {
                  id: 'stack-3',
                  content: (
                    <div className="flex h-full items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                          <Flame className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-foreground">
                            Monthly &amp; Yearly Wrapped
                          </p>
                          <p className="font-mono text-[10px] text-muted-foreground">
                            1080×1920 PNG · Masked Share Links
                          </p>
                        </div>
                      </div>
                      <Rocket className="h-4 w-4 text-emerald-400" />
                    </div>
                  ),
                },
              ]}
            />
          </div>

          {/* AvatarGroupHover (Craft #8) */}
          <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-4">
            <AvatarGroupHover items={showcaseAvatars} />
            <span className="font-mono text-[10px] text-muted-foreground">
              Hover cards &amp; avatars
            </span>
          </div>
        </motion.div>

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

      {/* SECTION 7 — Three Crosshair-Corner Feature Cards with 3D Tilt */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {CROSSHAIR_CARDS.map((card, idx) => (
            <CrosshairCard key={card.title} delay={idx * 0.08} {...card} />
          ))}
        </div>
      </section>

      {/* SECTION 8 — Overhead Volumetric Spotlight Finale CTA */}
      <section className="relative overflow-hidden px-4 py-32 text-center sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-14 left-1/2 flex -translate-x-1/2 flex-col items-center"
        >
          <div className="h-[3px] w-64 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_24px_4px_rgba(255,113,51,0.75)] sm:w-80" />
          <div className="h-52 w-[420px] -translate-y-1 bg-gradient-to-b from-primary/35 via-primary/10 to-transparent [clip-path:polygon(22%_0%,78%_0%,100%_100%,0%_100%)] blur-xl sm:w-[560px]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 mx-auto max-w-2xl pt-20"
        >
          <div className="inline-flex items-center gap-2 font-mono text-xl font-semibold text-foreground sm:text-2xl">
            <Wrench className="h-5 w-5 text-primary" />
            <span>Ship with</span>
            <ShimmerText className="font-bold">DevTrack</ShimmerText>
          </div>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-2 font-mono text-base text-muted-foreground sm:text-xl">
            <Zap className="h-4 w-4 text-primary" />
            <span>{t('landing.finaleHeadline')}</span>
          </p>

          <div className="mt-9">
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="group inline-flex h-12 items-center gap-2 rounded-full border border-primary/70 bg-card/90 px-8 text-sm font-semibold text-foreground shadow-[0_0_30px_-8px_rgba(255,113,51,0.6)] transition-all hover:scale-[1.02] hover:bg-primary hover:text-primary-foreground active:scale-[0.98]"
            >
              <span>{isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* SECTION 9 — 4-Column Structured Footer + Developer Attribution */}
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
                  href="https://github.com/Ememman"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Ememman on GitHub"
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

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 font-mono text-[11px] text-muted-foreground sm:flex-row">
            <span>
              © Copyright 2026, DevTrack — Personal Developer Journey &amp; Productivity Analytics.
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span>Developed By:</span>
              <a
                href="https://github.com/Ememman"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-primary transition-colors hover:underline"
              >
                <Github className="h-3.5 w-3.5" />
                https://github.com/Ememman
              </a>
            </span>
          </div>
        </div>
      </footer>

      {/* Floating Gooey Quick-Jump FAB (Craft #5) */}
      <GooeyPlusReveal
        actions={[
          {
            id: 'top',
            label: 'Back to Top',
            icon: <ArrowUp className="h-3.5 w-3.5" />,
            onClick: () => scrollToSection('top'),
          },
          {
            id: 'workflow',
            label: 'Workflow Demo',
            icon: <Flame className="h-3.5 w-3.5" />,
            onClick: () => scrollToSection('#workflow'),
          },
          {
            id: 'privacy',
            label: 'Privacy Architecture',
            icon: <ShieldCheck className="h-3.5 w-3.5" />,
            onClick: () => scrollToSection('#privacy'),
          },
        ]}
      />
    </div>
  );
}
