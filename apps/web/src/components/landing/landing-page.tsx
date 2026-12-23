'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  Flame,
  GitBranch,
  GitPullRequest,
  Github,
  Layers,
  Lock,
  Menu,
  Rocket,
  ShieldCheck,
  Terminal,
  X,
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
  CraftLikeButton,
  DropdownMorph,
  GooeyPlusReveal,
  IconSwap,
  ShimmerText,
  TextReveal,
} from '@/components/ui/craft-transitions';
import { useAuth } from '@/hooks/use-auth';
import { generateMultiavatarDataUri } from '@/lib/avatar';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import {
  CrosshairFlipCard,
  InteractiveWorkflowDemo,
  ScrollReveal,
  SpotlightFinale,
  StickyPillarsShowcase,
} from './landing-interactive-sections';
import { MovingSquaresGrid } from './moving-squares-grid';
import { TECH_STACK_ITEMS } from './tech-icons';
import { TypewriterHeading } from './typewriter-heading';

const LANDING_LIKED_KEY = 'devtrack_landing_liked';

const ECOSYSTEM_BADGES = [
  {
    label: 'GitHub GraphQL',
    icon: Github,
    activeClass: 'border-foreground/50 text-foreground bg-card shadow-[0_8px_22px_-12px_rgba(255,255,255,0.35)]',
    hoverClass: 'hover:border-foreground/45 hover:text-foreground',
    iconActive: 'text-foreground',
    iconHover: 'group-hover:text-foreground',
  },
  {
    label: 'MongoDB Atlas',
    icon: Layers,
    activeClass: 'border-emerald-400/55 text-emerald-400 bg-card shadow-[0_8px_22px_-12px_rgba(52,211,153,0.45)]',
    hoverClass: 'hover:border-emerald-400/50 hover:text-emerald-400',
    iconActive: 'text-emerald-400',
    iconHover: 'group-hover:text-emerald-400',
  },
  {
    label: 'Electron 45 Companion',
    icon: Terminal,
    activeClass: 'border-sky-400/55 text-sky-400 bg-card shadow-[0_8px_22px_-12px_rgba(56,189,248,0.45)]',
    hoverClass: 'hover:border-sky-400/50 hover:text-sky-400',
    iconActive: 'text-sky-400',
    iconHover: 'group-hover:text-sky-400',
  },
  {
    label: 'Chrome / Edge MV3',
    icon: Rocket,
    activeClass: 'border-primary/60 text-primary bg-card shadow-[0_8px_22px_-12px_rgba(255,113,51,0.5)]',
    hoverClass: 'hover:border-primary/55 hover:text-primary',
    iconActive: 'text-primary',
    iconHover: 'group-hover:text-primary',
  },
  {
    label: 'AES-256-GCM Keyring',
    icon: Lock,
    activeClass: 'border-amber-400/55 text-amber-400 bg-card shadow-[0_8px_22px_-12px_rgba(251,191,36,0.45)]',
    hoverClass: 'hover:border-amber-400/50 hover:text-amber-400',
    iconActive: 'text-amber-400',
    iconHover: 'group-hover:text-amber-400',
  },
  {
    label: 'WebAuthn Passkeys',
    icon: ShieldCheck,
    activeClass: 'border-violet-400/55 text-violet-400 bg-card shadow-[0_8px_22px_-12px_rgba(167,139,250,0.45)]',
    hoverClass: 'hover:border-violet-400/50 hover:text-violet-400',
    iconActive: 'text-violet-400',
    iconHover: 'group-hover:text-violet-400',
  },
];

const FLIP_CARDS = [
  {
    icon: Layers,
    title: 'Developer Journey',
    description:
      'Projects, milestones, daily engineering journal, auto-standup digests, goals, and uncapped achievements.',
    tags: ['Projects', 'Journal', 'Standup', 'Goals'],
  },
  {
    icon: GitBranch,
    title: 'Dev Tools & Vault',
    description:
      '100% local offline Snippets Vault and Dev Toolbox for JSON, JWT, Base64, Unix timestamps, and Web Crypto.',
    tags: ['Snippets', 'JSON / JWT', '100% Offline'],
  },
  {
    icon: Rocket,
    title: 'Monthly & Yearly Wrapped',
    description:
      'Story-grade recaps with trend analytics, 1080×1920 PNG share cards, and expiring read-only public links.',
    tags: ['Story Deck', '1080p PNG', 'Masked Links'],
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const toast = useToast();

  const [scrolled, setScrolled] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [liked, setLiked] = useState(false);
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [selectedEcosystem, setSelectedEcosystem] = useState<string | null>(null);
  const [activeArchLayer, setActiveArchLayer] = useState(0);

  // Quietly wake hosted Render API while visitor explores the landing page.
  useEffect(() => {
    void fetch('/api/v1/health/ping').catch(() => {});
  }, []);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(LANDING_LIKED_KEY) === 'true') {
        setLiked(true);
      }
    } catch {
      // Ignore storage access failures.
    }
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

  // Clean event handler — never calls another provider's setter inside a state updater!
  const handleToggleLike = () => {
    const next = !liked;
    setLiked(next);
    try {
      window.localStorage.setItem(LANDING_LIKED_KEY, String(next));
    } catch {
      // Ignore storage failures.
    }
    if (next) {
      setConfettiTrigger((n) => n + 1);
      toast.info(
        'Appreciated!',
        'Thanks for supporting DevTrack — star the repo on GitHub anytime.',
        2400,
      );
    }
  };

  const handleDemoSyncComplete = () => {
    setConfettiTrigger((c) => c + 1);
    toast.success(
      'Sync preview complete',
      'Incremental commits, PR cycle time & Focus Score refreshed.',
      2600,
    );
  };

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
      {/* Confetti Burst Overlay */}
      <ConfettiBurst trigger={confettiTrigger} />

      {/* Clean Floating Glassmorphic Header Navbar (No Scroll Bar, No Version Subtitle) */}
      <header className="sticky top-0 z-50 w-full">
        <div
          className={cn(
            'mx-auto transition-all duration-300',
            scrolled ? 'max-w-7xl px-3 pt-2.5 sm:px-6' : 'max-w-full px-0 pt-0',
          )}
        >
          <div
            className={cn(
              'mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-2 px-3 transition-all duration-300 sm:h-16 sm:gap-3 sm:px-6 lg:px-8',
              scrolled
                ? 'rounded-2xl border border-primary/25 bg-card/85 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.65)] backdrop-blur-xl'
                : 'border-b border-border/70 bg-background/80 backdrop-blur-xl',
            )}
          >
            {/* Brand Left */}
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-2 focus-visible:outline-none sm:gap-2.5"
            >
              <div className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:scale-105">
                <DevTrackLogo variant="badge" animated />
              </div>
              <span className="text-sm font-bold leading-none tracking-tight whitespace-nowrap text-foreground sm:text-base">
                Dev<span className="text-primary">Track</span>
              </span>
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
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="hidden items-center gap-1.5 sm:flex sm:gap-2">
                <LanguageSwitcher />
                <ThemeToggle />
              </div>

              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="dt-btn dt-btn-primary group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-primary-hover px-3 text-xs font-semibold whitespace-nowrap text-primary-foreground sm:px-3.5"
                >
                  <span>{t('landing.openDashboard')}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="dt-btn dt-btn-outline hidden h-9 shrink-0 items-center rounded-xl border border-border bg-card/85 px-3.5 text-xs font-medium whitespace-nowrap text-foreground hover:bg-elevated sm:inline-flex"
                  >
                    {t('landing.login')}
                  </Link>
                  <Link
                    href="/register"
                    className="dt-btn dt-btn-primary group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-primary-hover px-3.5 text-xs font-semibold whitespace-nowrap text-primary-foreground"
                  >
                    <span>{t('landing.signUp')}</span>
                    <ArrowRight className="hidden h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1 sm:inline" />
                  </Link>
                </>
              )}

              {/* Mobile Morphing Menu Button */}
              <div className="relative md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={mobileMenuOpen}
                  className="dt-btn dt-btn-outline flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-elevated/60 text-foreground"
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
                  className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-border bg-card p-2.5 shadow-2xl"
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

                    <div className="my-2 flex items-center justify-between gap-2 border-y border-border/70 py-2.5 sm:hidden">
                      <LanguageSwitcher />
                      <ThemeToggle />
                    </div>

                    {!isAuthenticated ? (
                      <div className="grid grid-cols-2 gap-1.5 pt-1 sm:grid-cols-1">
                        <Link
                          href="/login"
                          onClick={() => setMobileMenuOpen(false)}
                          className="block rounded-xl border border-border bg-elevated/50 px-3 py-2 text-center text-xs font-semibold whitespace-nowrap text-foreground hover:border-primary/50"
                        >
                          {t('landing.login')}
                        </Link>
                        <Link
                          href="/register"
                          onClick={() => setMobileMenuOpen(false)}
                          className="block rounded-xl bg-primary px-3 py-2 text-center text-xs font-semibold whitespace-nowrap text-primary-foreground sm:hidden"
                        >
                          {t('landing.signUp')}
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </DropdownMorph>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* SECTION 1 — Full-Viewport Hero with Diagonal Moving Squares Grid + Monumental DEVTRACK */}
      <section className="relative flex min-h-[76svh] flex-col items-center justify-center overflow-hidden px-4 py-16 text-center sm:min-h-[84vh] sm:px-6 sm:py-24">
        <MovingSquaresGrid squareSize={46} speed={0.28} />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[280px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[110px] sm:h-[380px] sm:w-[720px] sm:blur-[140px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 flex w-full max-w-6xl flex-col items-center"
        >
          <TextReveal>
            <h1 className="font-mono text-[40px] font-black tracking-[0.14em] text-foreground sm:text-7xl sm:tracking-[0.22em] md:text-8xl lg:text-[112px] xl:text-[128px]">
              DEV<ShimmerText>TRACK</ShimmerText>
            </h1>
          </TextReveal>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className="mt-5 font-mono text-[11px] font-medium tracking-[0.2em] text-muted-foreground sm:mt-6 sm:text-sm sm:tracking-[0.3em] md:text-base"
          >
            {t('landing.heroTagline')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.26 }}
            className="mt-8 flex w-full max-w-xs flex-col items-stretch justify-center gap-2.5 sm:mt-10 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-3"
          >
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="dt-btn dt-btn-primary group inline-flex h-12 items-center justify-center gap-2 rounded-full border border-primary/80 bg-gradient-to-r from-primary via-primary to-primary-hover px-8 text-sm font-semibold whitespace-nowrap text-primary-foreground"
            >
              <span>
                {isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            {!isAuthenticated ? (
              <Link
                href="/login"
                className="dt-btn dt-btn-outline inline-flex h-12 items-center justify-center rounded-full border border-border/90 bg-card/90 px-7 text-sm font-medium whitespace-nowrap text-muted-foreground backdrop-blur-md hover:bg-elevated/95 hover:text-foreground"
              >
                <span>{t('landing.login')}</span>
              </Link>
            ) : null}
          </motion.div>
        </motion.div>
      </section>

      {/* SECTION 2 — 5-Phrase Typewriter + Guided Interactive Tutorial Walkthrough */}
      <section
        id="workflow"
        className="mx-auto w-full max-w-5xl px-3.5 py-12 sm:px-6 sm:py-24"
      >
        <ScrollReveal>
          <div className="mb-8 text-center sm:mb-10">
            <TypewriterHeading
              phrases={typewriterPhrases}
              className="text-2xl sm:text-4xl"
            />
          </div>

          <InteractiveWorkflowDemo
            isAuthenticated={isAuthenticated}
            signUpLabel={t('landing.signUp')}
            dashboardLabel={t('landing.openDashboard')}
            onSyncComplete={handleDemoSyncComplete}
          />
        </ScrollReveal>
      </section>

      {/* SECTION 3 — Centered Narrative Statement */}
      <section className="mx-auto flex max-w-4xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
        <ScrollReveal className="space-y-3 sm:space-y-4">
          <p className="text-2xl font-bold tracking-tight text-muted-foreground/60 sm:text-5xl">
            {t('landing.narrativeTop')}
          </p>
          <h2 className="bg-gradient-to-r from-primary via-orange-400 to-amber-300 bg-clip-text font-mono text-3xl font-extrabold tracking-tight text-transparent sm:text-6xl">
            {t('landing.narrativeBottom')}
          </h2>
          <p className="mx-auto max-w-2xl pt-2 font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {t('landing.narrativeBody')}
          </p>
          <div className="pt-5">
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="dt-btn dt-btn-primary group inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-hover px-7 text-sm font-semibold text-primary-foreground"
            >
              <span>{t('landing.launchWorkspace')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </ScrollReveal>
      </section>

      {/* SECTION 4 — Infinite Tech Stack Marquee with Bigger Brand SVG Icons */}
      <section className="border-y border-border/60 py-16 sm:py-20">
        <ScrollReveal className="mx-auto max-w-5xl px-4 text-center">
          <h2 className="bg-gradient-to-r from-primary via-amber-400 to-sky-400 bg-clip-text font-mono text-2xl font-bold tracking-tight text-transparent sm:text-4xl">
            {t('landing.stackHeading')}
          </h2>
        </ScrollReveal>

        <ScrollReveal
          delay={0.08}
          className="relative mt-6 overflow-x-clip overflow-y-visible py-4 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] sm:mt-10 sm:py-5 sm:[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
        >
          <div className="devtrack-marquee-track items-center gap-4 sm:gap-6">
            {[...TECH_STACK_ITEMS, ...TECH_STACK_ITEMS].map((tech, idx) => {
              const isSelected = selectedTech === tech.id;
              return (
                <button
                  key={`${tech.id}-${idx}`}
                  type="button"
                  onClick={() =>
                    setSelectedTech((prev) => (prev === tech.id ? null : tech.id))
                  }
                  aria-pressed={isSelected}
                  className={cn(
                    'dt-btn dt-btn-outline group flex cursor-pointer items-center gap-3.5 rounded-2xl border bg-card/85 px-5 py-3.5 font-mono text-sm font-semibold hover:bg-card hover:text-foreground sm:gap-4 sm:px-7 sm:py-5 sm:text-base',
                    isSelected
                      ? '-translate-y-1 border-primary/70 bg-card text-foreground shadow-[0_10px_26px_-12px_rgba(255,113,51,0.5)]'
                      : 'border-border/80 text-muted-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:opacity-100 group-hover:grayscale-0',
                      isSelected ? 'scale-110 opacity-100 grayscale-0' : 'opacity-75 grayscale',
                    )}
                  >
                    {tech.icon}
                  </span>
                  <span>{tech.name}</span>
                </button>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* SECTION 5 — Native Smooth Sticky-Scroll Pillars Showcase */}
      <StickyPillarsShowcase />

      {/* SECTION 6 — Enhanced Glassmorphic Architecture & Security Showcase */}
      <section
        id="ecosystem"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
      >
        <ScrollReveal className="group/arch relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-card/90 via-card/80 to-primary/[0.08] p-5 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl transition-colors duration-300 hover:border-primary/45 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-12 h-56 w-56 rounded-full bg-primary/20 blur-3xl transition-opacity duration-500 group-hover/arch:opacity-100"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-12 h-52 w-52 rounded-full bg-sky-500/10 blur-3xl"
          />

          {/* Top Bar */}
          <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_10px_rgba(255,113,51,0.9)]" />
              </span>
              <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
                SECURITY &amp; OWNERSHIP
              </p>
              <span className="hidden rounded-full border border-border/80 bg-elevated/70 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
                LOCAL-FIRST · OPEN ARCHITECTURE
              </span>
            </div>
            {/* Honest toggleable heart button — no hardcoded count */}
            <CraftLikeButton
              liked={liked}
              onToggle={handleToggleLike}
              label={liked ? 'Liked DevTrack' : 'Appreciate DevTrack'}
            />
          </div>

          {/* Two-column Architecture Body */}
          <div className="relative mt-6 grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            {/* Left Column: Editorial Narrative + Verifiable Guarantees */}
            <div className="space-y-5 md:col-span-5">
              <p className="font-mono text-xs leading-relaxed text-foreground/90 sm:text-[13px]">
                &ldquo;DevTrack unites GitHub GraphQL velocity, local-first desktop focus tracking, and story-grade Monthly &amp; Yearly Wrapped in one verifiable, privacy-respecting developer suite.&rdquo;
              </p>

              <div className="flex flex-wrap gap-2">
                {[
                  'Zero Source Code Stored',
                  'Step-Up Auth & Passkeys',
                  'Full JSON/CSV Export',
                ].map((pill) => (
                  <span
                    key={pill}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-elevated/60 px-2.5 py-1 font-mono text-[10px] font-medium text-muted-foreground"
                  >
                    <ShieldCheck className="h-3 w-3 text-primary" />
                    {pill}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-3 pt-1">
                <AvatarGroupHover items={showcaseAvatars} />
                <span className="font-mono text-[10px] leading-snug text-muted-foreground">
                  Built for solo builders &amp; privacy-first engineers
                </span>
              </div>
            </div>

            {/* Right Column: Interactive Layer Switcher + Glassmorphic Deck */}
            <div className="space-y-4 md:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-xl border border-border/80 bg-elevated/50 p-1">
                  {[
                    { idx: 0, label: '01 Stack' },
                    { idx: 1, label: '02 Security' },
                    { idx: 2, label: '03 Wrapped' },
                  ].map((tab) => {
                    const active = activeArchLayer === tab.idx;
                    return (
                      <button
                        key={tab.idx}
                        type="button"
                        data-no-btn-hover
                        onClick={() => setActiveArchLayer(tab.idx)}
                        className={cn(
                          'relative cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors',
                          active
                            ? 'text-primary-foreground'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {active ? (
                          <motion.span
                            layoutId="arch-layer-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-primary shadow-sm shadow-primary/35"
                          />
                        ) : null}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="font-mono text-[10px] tracking-wide text-muted-foreground">
                  Click page to turn · 0{activeArchLayer + 1} / 03
                </span>
              </div>

              <div className="pb-6">
                <CardStackHover
                  className="h-36 sm:h-32"
                  activeIndex={activeArchLayer}
                  onSelect={setActiveArchLayer}
                  cards={[
                    {
                      id: 'stack-1',
                      content: (
                        <div className="flex h-full items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary shadow-[0_0_20px_-6px_rgba(255,113,51,0.55)]">
                              <Terminal className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground sm:text-sm">
                                Local-First Monorepo
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                                Next.js 16 · NestJS 11 · Electron 45 · MV3
                              </p>
                            </div>
                          </div>
                          <GitPullRequest className="h-4 w-4 shrink-0 text-primary" />
                        </div>
                      ),
                    },
                    {
                      id: 'stack-2',
                      content: (
                        <div className="flex h-full items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-400 shadow-[0_0_20px_-6px_rgba(56,189,248,0.5)]">
                              <Lock className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground sm:text-sm">
                                AES-256-GCM + Passkeys &amp; 2FA
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                                Rotating HttpOnly Cookies · Versioned Keyring
                              </p>
                            </div>
                          </div>
                          <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
                        </div>
                      ),
                    },
                    {
                      id: 'stack-3',
                      content: (
                        <div className="flex h-full items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-400 shadow-[0_0_20px_-6px_rgba(52,211,153,0.5)]">
                              <Flame className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground sm:text-sm">
                                Weekly, Monthly &amp; Yearly Wrapped
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                                1080×1920 PNG · Masked Expiring Share Links
                              </p>
                            </div>
                          </div>
                          <Rocket className="h-4 w-4 shrink-0 text-emerald-400" />
                        </div>
                      ),
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.08}>
          <p className="mt-10 text-center font-mono text-xs text-muted-foreground sm:mt-12">
            Built on a modern, verifiable full-stack architecture
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            {ECOSYSTEM_BADGES.map(
              ({ label, icon: BadgeIcon, activeClass, hoverClass, iconActive, iconHover }) => {
                const isSelected = selectedEcosystem === label;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedEcosystem((prev) => (prev === label ? null : label))
                    }
                    className={cn(
                      'dt-btn group inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-tight backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 sm:px-4 sm:py-2 sm:text-xs',
                      isSelected
                        ? cn('-translate-y-0.5', activeClass)
                        : cn(
                            'border-border/80 bg-card/75 text-muted-foreground/85 hover:bg-card',
                            hoverClass,
                          ),
                    )}
                  >
                    <BadgeIcon
                      className={cn(
                        'h-3.5 w-3.5 transition-all duration-200',
                        isSelected
                          ? cn('scale-110 opacity-100 grayscale-0', iconActive)
                          : cn(
                              'text-muted-foreground/75 opacity-75 grayscale group-hover:scale-110 group-hover:opacity-100 group-hover:grayscale-0',
                              iconHover,
                            ),
                      )}
                    />
                    <span>{label}</span>
                  </button>
                );
              },
            )}
          </div>
        </ScrollReveal>
      </section>

      {/* SECTION 7 — Three Click-to-Flip Crosshair Cards (Front = Icon Only, Back = Details) */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          {FLIP_CARDS.map((card, idx) => (
            <CrosshairFlipCard key={card.title} delay={idx * 0.08} {...card} />
          ))}
        </div>
      </section>

      {/* SECTION 8 — Scroll-Reactive Overhead Flashlight Beam Finale CTA */}
      <SpotlightFinale
        isAuthenticated={isAuthenticated}
        finaleHeadline={t('landing.finaleHeadline')}
        ctaLabel={
          isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')
        }
      />

      {/* SECTION 9 — 4-Column Structured Footer + Developer Attribution */}
      <footer className="border-t border-border/70 bg-card/40 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
            <div className="col-span-2 space-y-4 lg:col-span-1">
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
                  className="dt-btn dt-btn-outline flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card hover:text-primary"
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
                className="inline-flex items-center gap-1 font-semibold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:decoration-primary"
              >
                James Emmanel Mendoza
              </a>
            </span>
          </div>
        </div>
      </footer>

      {/* Floating Gooey Quick-Jump FAB */}
      <GooeyPlusReveal
        className="right-4 bottom-5 md:right-5 md:bottom-6"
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
