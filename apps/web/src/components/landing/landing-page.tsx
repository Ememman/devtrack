'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  Cpu,
  Flame,
  GitBranch,
  GitPullRequest,
  Layers,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  Terminal,
  Workflow,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { GitHubIcon as Github } from '@/components/shared/brand-icons';
import {
  AvatarGroupHover,
  CardStackHover,
  ConfettiBurst,
  CraftLikeButton,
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
import { LandingShell } from './landing-shell';
import { MovingSquaresGrid } from './moving-squares-grid';
import { TECH_STACK_ITEMS } from './tech-icons';
import { TypewriterHeading } from './typewriter-heading';

const LANDING_LIKED_KEY = 'devtrack_landing_liked';

const ECOSYSTEM_BADGES = [
  {
    label: 'GitHub GraphQL',
    icon: Github,
    activeClass:
      'border-foreground/50 text-foreground bg-card shadow-[0_8px_22px_-12px_rgba(20,23,31,0.28)] dark:shadow-[0_8px_22px_-12px_rgba(255,255,255,0.35)]',
    hoverClass: 'hover:border-foreground/45 hover:text-foreground',
    iconActive: 'text-foreground',
    iconHover: 'group-hover:text-foreground',
  },
  {
    label: 'MongoDB Atlas',
    icon: Layers,
    activeClass:
      'border-emerald-600/55 dark:border-emerald-400/55 text-emerald-700 dark:text-emerald-400 bg-card shadow-[0_8px_22px_-12px_rgba(16,185,129,0.4)]',
    hoverClass:
      'hover:border-emerald-600/50 dark:hover:border-emerald-400/50 hover:text-emerald-700 dark:hover:text-emerald-400',
    iconActive: 'text-emerald-700 dark:text-emerald-400',
    iconHover: 'group-hover:text-emerald-700 dark:group-hover:text-emerald-400',
  },
  {
    label: 'Electron 45 Companion',
    icon: Terminal,
    activeClass:
      'border-sky-600/55 dark:border-sky-400/55 text-sky-700 dark:text-sky-400 bg-card shadow-[0_8px_22px_-12px_rgba(14,165,233,0.4)]',
    hoverClass:
      'hover:border-sky-600/50 dark:hover:border-sky-400/50 hover:text-sky-700 dark:hover:text-sky-400',
    iconActive: 'text-sky-700 dark:text-sky-400',
    iconHover: 'group-hover:text-sky-700 dark:group-hover:text-sky-400',
  },
  {
    label: 'Chrome / Edge MV3',
    icon: Rocket,
    activeClass:
      'border-primary/60 text-primary bg-card shadow-[0_8px_22px_-12px_rgba(204,65,11,0.42)] dark:shadow-[0_8px_22px_-12px_rgba(255,113,51,0.5)]',
    hoverClass: 'hover:border-primary/55 hover:text-primary',
    iconActive: 'text-primary',
    iconHover: 'group-hover:text-primary',
  },
  {
    label: 'AES-256-GCM Keyring',
    icon: Lock,
    activeClass:
      'border-amber-600/55 dark:border-amber-400/55 text-amber-700 dark:text-amber-400 bg-card shadow-[0_8px_22px_-12px_rgba(217,119,6,0.4)]',
    hoverClass:
      'hover:border-amber-600/50 dark:hover:border-amber-400/50 hover:text-amber-700 dark:hover:text-amber-400',
    iconActive: 'text-amber-700 dark:text-amber-400',
    iconHover: 'group-hover:text-amber-700 dark:group-hover:text-amber-400',
  },
  {
    label: 'WebAuthn Passkeys',
    icon: ShieldCheck,
    activeClass:
      'border-violet-600/55 dark:border-violet-400/55 text-violet-700 dark:text-violet-400 bg-card shadow-[0_8px_22px_-12px_rgba(124,58,237,0.4)]',
    hoverClass:
      'hover:border-violet-600/50 dark:hover:border-violet-400/50 hover:text-violet-700 dark:hover:text-violet-400',
    iconActive: 'text-violet-700 dark:text-violet-400',
    iconHover: 'group-hover:text-violet-700 dark:group-hover:text-violet-400',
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
    title: 'Wrapped & AI Recaps',
    description:
      'Weekly Recaps, story-grade Monthly & Yearly Wrapped with 1080×1920 PNG cards, masked links, and SHA-256 verified AI summaries.',
    tags: ['Weekly Recap', '1080p PNG', 'Opt-In AI'],
  },
];

const DEEP_DIVE_PAGES = [
  {
    href: '/workflow',
    tag: '01 · WORKFLOW',
    title: 'Interactive Pipeline',
    description: 'Capture, redact, correlate & ship in four quiet steps.',
    icon: Workflow,
  },
  {
    href: '/features',
    tag: '02 · FEATURES',
    title: 'Visual Bento & Index',
    description: 'Attention Inbox, CI/DORA, Calendar, Wrapped & AI.',
    icon: Sparkles,
  },
  {
    href: '/privacy-architecture',
    tag: '03 · PRIVACY',
    title: 'Live Redaction Simulator',
    description: 'Toggle local rules and inspect SHA-256 AI payloads.',
    icon: ShieldCheck,
  },
  {
    href: '/ecosystem',
    tag: '04 · ECOSYSTEM',
    title: '4-Client Explorer',
    description: 'Web, Electron 45, Chrome MV3 & VS Code monorepo.',
    icon: Cpu,
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const toast = useToast();

  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [liked, setLiked] = useState(false);
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [selectedEcosystem, setSelectedEcosystem] = useState<string | null>(null);
  const [activeArchLayer, setActiveArchLayer] = useState(0);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(LANDING_LIKED_KEY) === 'true') {
        setLiked(true);
      }
    } catch {
      // Ignore storage access failures.
    }
  }, []);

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
    <LandingShell
      fabActions={[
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
          id: 'ecosystem',
          label: 'Security & Architecture',
          icon: <ShieldCheck className="h-3.5 w-3.5" />,
          onClick: () => scrollToSection('#ecosystem'),
        },
      ]}
    >
      {/* Confetti Burst Overlay */}
      <ConfettiBurst trigger={confettiTrigger} />

      {/* SECTION 1 — Full-Viewport Hero with Diagonal Moving Squares Grid + Release Pill + DEVTRACK */}
      <section className="relative flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center overflow-hidden px-4 py-14 text-center sm:min-h-[calc(100svh-4rem)] sm:px-6 sm:py-20">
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
          {/* New Capabilities Announcement Banner */}
          <Link
            href="/features"
            className="dt-btn dt-btn-outline group mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-primary/40 bg-card/85 px-3 py-1.5 font-mono text-[10px] font-medium text-foreground shadow-md backdrop-blur-md sm:mb-8 sm:px-4 sm:text-[11px]"
          >
            <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold text-primary-foreground sm:text-[10px]">
              NEW
            </span>
            <span className="min-w-0 truncate">
              VS Code · Attention Inbox · CI/DORA · Calendar · Opt-In AI Summaries
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>

          <TextReveal>
            <h1 className="font-mono text-[clamp(2.25rem,11vw,8rem)] font-black leading-none tracking-[0.12em] text-foreground sm:tracking-[0.22em]">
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
              className="dt-btn dt-btn-stroke group inline-flex h-12 items-center justify-center gap-2.5 rounded-2xl px-8 text-sm font-semibold whitespace-nowrap backdrop-blur-md"
            >
              <span>
                {isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            {!isAuthenticated ? (
              <Link
                href="/login"
                className="dt-btn dt-btn-surface group inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-7 text-sm font-semibold whitespace-nowrap backdrop-blur-md"
              >
                <span>{t('landing.login')}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            ) : null}
          </motion.div>
        </motion.div>
      </section>

      {/* SECTION 1.5 — 4 Dedicated Navigation Deep-Dive Pages Bento */}
      <section className="border-y border-border/70 bg-card/30 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEEP_DIVE_PAGES.map((card, idx) => {
              const Icon = card.icon;
              return (
                <ScrollReveal key={card.href} delay={idx * 0.05}>
                  <Link
                    href={card.href}
                    className="dt-btn dt-btn-outline group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card/85 p-5 text-left backdrop-blur-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-primary uppercase">
                          {card.tag}
                        </span>
                        <Icon className="h-4 w-4 text-primary transition-transform duration-200 group-hover:scale-110" />
                      </div>
                      <h2 className="mt-2.5 font-mono text-sm font-bold text-foreground">
                        {card.title}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {card.description}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-primary">
                      <span>Open page</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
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
          <p className="text-2xl font-bold tracking-tight text-muted-foreground sm:text-5xl">
            {t('landing.narrativeTop')}
          </p>
          <h2 className="bg-gradient-to-r from-primary via-orange-500 to-amber-500 bg-clip-text font-mono text-3xl font-extrabold tracking-tight text-transparent sm:text-6xl">
            {t('landing.narrativeBottom')}
          </h2>
          <p className="mx-auto max-w-2xl pt-2 font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {t('landing.narrativeBody')}
          </p>
          <div className="mx-auto flex w-full max-w-xs flex-col items-stretch justify-center gap-2.5 pt-5 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="dt-btn dt-btn-stroke group inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-7 text-sm font-semibold backdrop-blur-md"
            >
              <span>{t('landing.launchWorkspace')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <Link
              href="/workflow"
              className="dt-btn dt-btn-surface group inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-6 text-sm font-semibold backdrop-blur-md"
            >
              <span>Explore Full Workflow</span>
            </Link>
          </div>
        </ScrollReveal>
      </section>

      {/* SECTION 4 — Infinite Tech Stack Marquee with Bigger Brand SVG Icons */}
      <section className="border-y border-border/60 py-16 sm:py-20">
        <ScrollReveal className="mx-auto max-w-5xl px-4 text-center">
          <h2 className="bg-gradient-to-r from-primary via-amber-500 to-sky-500 bg-clip-text font-mono text-2xl font-bold tracking-tight text-transparent sm:text-4xl">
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
        <ScrollReveal className="group/arch relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-card/95 via-card/85 to-primary/[0.08] p-5 shadow-[0_24px_56px_-24px_rgba(15,23,42,0.16)] dark:shadow-[0_28px_70px_-24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl transition-colors duration-300 hover:border-primary/45 sm:p-8">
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

            {/* Right Column: Interactive Layer Switcher + 3D Book Page-Turn Deck */}
            <div className="min-w-0 space-y-4 md:col-span-7">
              <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="flex w-full items-center gap-1 rounded-xl border border-border/80 bg-elevated/50 p-1 sm:w-auto">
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
                          'relative flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-center font-mono text-[10px] font-semibold whitespace-nowrap transition-colors sm:flex-none sm:px-2.5 sm:py-1',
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
                  Tap page to turn · 0{activeArchLayer + 1} / 03
                </span>
              </div>

              <div className="pb-6">
                <CardStackHover
                  className="h-44 sm:h-36"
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
                            'border-border/80 bg-card/75 text-muted-foreground hover:bg-card',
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
                              'text-muted-foreground opacity-75 grayscale group-hover:scale-110 group-hover:opacity-100 group-hover:grayscale-0',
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

      {/* SECTION 7 — Three Click-to-Reveal Glassmorphic Crosshair Cards */}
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
    </LandingShell>
  );
}
