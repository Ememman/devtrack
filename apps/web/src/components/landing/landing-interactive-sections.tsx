'use client';

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  Cpu,
  Flame,
  GitCommitHorizontal,
  Github,
  Layers,
  Lock,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Timer,
  Wrench,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CraftCheckbox,
  DissolveClearInput,
  ErrorShake,
  IconSwap,
  LearnMoreHover,
  NumberPopIn,
  OrganicShimmer,
  ShimmerText,
  SkeletonReveal,
  SuccessCheck,
  TextStateSwap,
  Tilt3DCard,
} from '@/components/ui/craft-transitions';
import { cn } from '@/lib/utils';
import {
  FocusMatrixArt,
  PrivacyBarsArt,
  VelocityMosaicArt,
} from './landing-art';

/* ============================================================================
 * 1. STICKY SCROLL-PINNED PILLARS STAGE (ONE UNIFIED SCROLL CONTENT)
 * ========================================================================== */

interface PillarStage {
  id: string;
  step: string;
  bgClass: string;
  title: string;
  titleColor: string;
  subtitle: string;
  subtitleColor: string;
  badgeText: string;
  badgeClass: string;
  badgeIcon: typeof GitCommitHorizontal;
  cardBgClass: string;
  cardTitle: string;
  cardBody: string;
  ctaLabel: string;
  ctaHref: string;
  ctaColor: string;
  art: ReactNode;
}

const PILLAR_STAGES: PillarStage[] = [
  {
    id: 'discipline',
    step: '01',
    bgClass: 'from-[#2A0A08] via-[#1B0605] to-[#0D0506]',
    title: 'Build with Discipline',
    titleColor: 'text-amber-300',
    subtitle:
      'Connect your GitHub once — track every commit, pull request, review, and daily contribution automatically.',
    subtitleColor: 'text-orange-300/90',
    badgeText: 'CONSISTENCY MATTERS',
    badgeClass:
      'border-amber-400/40 bg-gradient-to-r from-amber-500/80 to-orange-700/80 text-white shadow-md',
    badgeIcon: GitCommitHorizontal,
    cardBgClass: 'border-orange-500/25 bg-black/45',
    cardTitle: 'Incremental GitHub Sync',
    cardBody:
      'Rate-limit aware REST & GraphQL syncing with distributed MongoDB locks, webhook deduplication, and PR cycle-time metrics — strictly scoped to your personal and collaborator repos.',
    ctaLabel: 'Connect GitHub',
    ctaHref: '/register',
    ctaColor: 'text-amber-300',
    art: <VelocityMosaicArt />,
  },
  {
    id: 'clarity',
    step: '02',
    bgClass: 'from-[#071535] via-[#061028] to-[#070B14]',
    title: 'Focus with Clarity',
    titleColor: 'text-sky-400',
    subtitle:
      'Pair the Windows Electron Companion and Chrome/Edge MV3 extension for accurate deep-work time and Focus Score rollups.',
    subtitleColor: 'text-sky-300/85',
    badgeText: 'OFFLINE-FIRST ENGINE',
    badgeClass:
      'border-sky-400/40 bg-sky-600/80 text-white shadow-md shadow-sky-500/25',
    badgeIcon: Cpu,
    cardBgClass: 'border-sky-400/25 bg-[#0B1D46]/80',
    cardTitle: 'Persistent Focus & Queue Sync',
    cardBody:
      'Disk-backed offline queue with idempotent batch retries, DST-safe daily rollups, manual segment split/merge/undo, and floating timers that stay visible across tabs and apps.',
    ctaLabel: 'Explore Focus Timer',
    ctaHref: '/register',
    ctaColor: 'text-sky-300',
    art: <FocusMatrixArt />,
  },
  {
    id: 'privacy',
    step: '03',
    bgClass: 'from-[#230B3F] via-[#170829] to-[#0A0812]',
    title: 'Own Your Telemetry',
    titleColor: 'text-violet-300',
    subtitle:
      'Personal developer analytics — never employee surveillance. Every redaction rule runs locally before anything leaves your machine.',
    subtitleColor: 'text-violet-200/85',
    badgeText: 'PRIVACY BY DESIGN',
    badgeClass: 'border-violet-400/40 bg-violet-950/85 text-violet-100',
    badgeIcon: ShieldCheck,
    cardBgClass: 'border-violet-400/25 bg-[#2E0F54]/80',
    cardTitle: 'Zero-Surveillance Privacy Center',
    cardBody:
      'No source code, keystrokes, or screenshots ever recorded. Includes scrypt + TOTP 2FA, HttpOnly rotating refresh sessions, configurable raw-data retention, JSON/CSV export, and full cascade account deletion.',
    ctaLabel: 'Read Privacy Policy',
    ctaHref: '/privacy-policy',
    ctaColor: 'text-violet-300',
    art: <PrivacyBarsArt />,
  },
];

export function StickyPillarsShowcase() {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const idx = latest < 0.34 ? 0 : latest < 0.68 ? 1 : 2;
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  });

  const jumpToStage = (idx: number) => {
    const el = runwayRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetProgress = idx === 0 ? 0.05 : idx === 1 ? 0.5 : 0.92;
    window.scrollTo({
      top: docTop + scrollable * targetProgress,
      behavior: 'smooth',
    });
  };

  const current = PILLAR_STAGES[activeIndex];
  const BadgeIcon = current.badgeIcon;

  return (
    <section
      id="features"
      ref={runwayRef}
      className="relative h-[300vh] w-full border-b border-border/50"
    >
      {/* Anchor target for #privacy smooth nav link */}
      <div id="privacy" className="pointer-events-none absolute top-[66%] h-1 w-1" />

      {/* Pinned single-screen viewport stage — only the inner content advances as you scroll */}
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden text-white">
        {/* Smoothly cross-fading full-bleed atmospheric background */}
        {PILLAR_STAGES.map((stage, idx) => (
          <motion.div
            key={stage.id}
            aria-hidden="true"
            initial={false}
            animate={{ opacity: activeIndex === idx ? 1 : 0 }}
            transition={{ duration: 0.55, ease: 'easeInOut' }}
            className={cn(
              'pointer-events-none absolute inset-0 bg-gradient-to-b',
              stage.bgClass,
            )}
          />
        ))}
        <div
          aria-hidden="true"
          className="devtrack-dot-matrix pointer-events-none absolute inset-0 opacity-25"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center gap-6 px-4 py-12 sm:px-6 lg:px-8">
          <div className="w-full flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 28, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -28, filter: 'blur(4px)' }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-8 sm:space-y-10"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center gap-3 font-mono text-xs text-white/60">
                    <span>
                      {current.step} / 0{PILLAR_STAGES.length}
                    </span>
                    <span className="h-px w-10 bg-white/25" />
                    <span className="uppercase tracking-[0.2em]">
                      Scroll to explore
                    </span>
                  </div>
                  <h2
                    className={cn(
                      'font-mono text-3xl font-bold tracking-tight sm:text-5xl',
                      current.titleColor,
                    )}
                  >
                    {current.title}
                  </h2>
                  <p
                    className={cn(
                      'max-w-2xl font-mono text-xs leading-relaxed sm:text-base',
                      current.subtitleColor,
                    )}
                  >
                    {current.subtitle}
                  </p>
                  <div className="pt-1">
                    <span
                      className={cn(
                        'inline-flex items-center gap-2 rounded-md border px-4 py-2 font-mono text-[11px] font-bold tracking-widest uppercase',
                        current.badgeClass,
                      )}
                    >
                      <BadgeIcon className="h-3.5 w-3.5" />
                      {current.badgeText}
                    </span>
                  </div>
                </div>

                <div
                  className={cn(
                    'grid grid-cols-1 items-center gap-8 rounded-2xl border p-6 backdrop-blur-md md:grid-cols-2 sm:p-10',
                    current.cardBgClass,
                  )}
                >
                  <div className="space-y-4">
                    <h3 className="font-mono text-xl font-bold text-white">
                      {current.cardTitle}
                    </h3>
                    <p className="font-mono text-xs leading-relaxed text-white/80 sm:text-sm">
                      {current.cardBody}
                    </p>
                    <Link href={current.ctaHref} className="inline-block pt-1">
                      <LearnMoreHover className={current.ctaColor}>
                        {current.ctaLabel}
                      </LearnMoreHover>
                    </Link>
                  </div>
                  <div className="flex justify-center md:justify-end">
                    <Tilt3DCard maxTilt={6}>{current.art}</Tilt3DCard>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right-side vertical stage indicator rail */}
          <div className="hidden flex-col items-center gap-3 sm:flex">
            {PILLAR_STAGES.map((stage, idx) => {
              const active = activeIndex === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => jumpToStage(idx)}
                  aria-label={`Jump to ${stage.title}`}
                  className={cn(
                    'group flex cursor-pointer items-center gap-2 py-1 text-right font-mono text-[11px] transition-all',
                    active ? 'text-white' : 'text-white/40 hover:text-white/75',
                  )}
                >
                  <span className="hidden md:inline">{stage.step}</span>
                  <span
                    className={cn(
                      'block w-1.5 rounded-full transition-all duration-300',
                      active
                        ? 'h-10 bg-primary shadow-[0_0_12px_rgba(255,113,51,0.8)]'
                        : 'h-3 bg-white/30 group-hover:bg-white/60',
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. CLICK-TO-FLIP CROSSHAIR CARD (FRONT = ICON ONLY, BACK = DETAILS)
 * ========================================================================== */

export function CrosshairFlipCard({
  icon: Icon,
  title,
  description,
  tags,
  delay = 0,
}: {
  icon: typeof Layers;
  title: string;
  description: string;
  tags: string[];
  delay?: number;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1200 }}
      className="h-[300px] w-full"
    >
      <motion.button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped}
        aria-label={flipped ? `Hide ${title} details` : `Reveal ${title} details`}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="group relative h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        {/* FRONT FACE — Icon Only + Architectural Crosshair Corners */}
        <div
          style={{ backfaceVisibility: 'hidden' }}
          className="absolute inset-0 flex flex-col items-center justify-center border border-border/80 bg-card/65 p-8 transition-colors group-hover:border-primary/55 group-hover:bg-card/90"
        >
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

          <motion.div
            whileHover={{ scale: 1.08, rotate: -3 }}
            transition={{ type: 'spring', stiffness: 380, damping: 20 }}
            className="flex h-20 w-20 items-center justify-center rounded-2xl border border-border bg-elevated/85 text-foreground shadow-lg transition-colors group-hover:border-primary/60 group-hover:bg-primary/15 group-hover:text-primary"
          >
            <Icon className="h-10 w-10" />
          </motion.div>
        </div>

        {/* BACK FACE — Revealed on Click */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className="absolute inset-0 flex flex-col justify-between border border-primary/55 bg-gradient-to-br from-card via-card to-primary/12 p-6 shadow-2xl"
        >
          <span className="pointer-events-none absolute -top-2 -left-2 font-mono text-sm leading-none text-primary">
            +
          </span>
          <span className="pointer-events-none absolute -top-2 -right-2 font-mono text-sm leading-none text-primary">
            +
          </span>
          <span className="pointer-events-none absolute -bottom-2 -left-2 font-mono text-sm leading-none text-primary">
            +
          </span>
          <span className="pointer-events-none absolute -bottom-2 -right-2 font-mono text-sm leading-none text-primary">
            +
          </span>

          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/40 bg-primary/15 text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-elevated/70 px-2.5 py-1 font-mono text-[10px] text-muted-foreground">
              <RotateCcw className="h-3 w-3 text-primary" />
              Flip
            </span>
          </div>

          <div className="space-y-2">
            <h3 className="font-mono text-base font-bold tracking-tight text-foreground">
              {title}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-medium text-primary"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </motion.button>
    </motion.div>
  );
}

/* ============================================================================
 * 3. SCROLL-DRIVEN VOLUMETRIC FLASHLIGHT FINALE (LIGHT ON DOWN / OFF UP)
 * ========================================================================== */

export function SpotlightFinale({
  isAuthenticated,
  finaleHeadline,
  ctaLabel,
}: {
  isAuthenticated: boolean;
  finaleHeadline: string;
  ctaLabel: string;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 90%', 'center 52%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    mass: 0.5,
  });

  const barScaleX = useTransform(smoothProgress, [0, 1], [0.22, 1]);
  const barOpacity = useTransform(smoothProgress, [0, 0.3, 1], [0.15, 0.65, 1]);
  const beamOpacity = useTransform(smoothProgress, [0, 0.25, 1], [0, 0.45, 1]);
  const beamScaleY = useTransform(smoothProgress, [0, 1], [0.25, 1]);
  const contentOpacity = useTransform(smoothProgress, [0.1, 0.85], [0.28, 1]);
  const contentY = useTransform(smoothProgress, [0, 1], [22, 0]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden px-4 py-36 text-center sm:px-6"
    >
      {/* Scroll-driven horizontal lamp bar + volumetric downward beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 left-1/2 flex -translate-x-1/2 flex-col items-center"
      >
        <motion.div
          style={{ scaleX: barScaleX, opacity: barOpacity }}
          className="h-[3px] w-72 origin-center rounded-full bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_28px_6px_rgba(255,113,51,0.85)] sm:w-96"
        />
        <motion.div
          style={{
            opacity: beamOpacity,
            scaleY: beamScaleY,
            transformOrigin: 'top center',
          }}
          className="h-64 w-[460px] -translate-y-0.5 bg-gradient-to-b from-primary/45 via-primary/14 to-transparent [clip-path:polygon(20%_0%,80%_0%,100%_100%,0%_100%)] blur-xl sm:w-[640px]"
        />
      </div>

      <motion.div
        style={{ opacity: contentOpacity, y: contentY }}
        className="relative z-10 mx-auto max-w-2xl pt-20"
      >
        <div className="inline-flex items-center gap-2 font-mono text-xl font-semibold text-foreground sm:text-2xl">
          <Wrench className="h-5 w-5 text-primary" />
          <span>Ship with</span>
          <ShimmerText className="font-bold">DevTrack</ShimmerText>
        </div>
        <p className="mt-3 flex flex-wrap items-center justify-center gap-2 font-mono text-base text-muted-foreground sm:text-xl">
          <Zap className="h-4 w-4 text-primary" />
          <span>{finaleHeadline}</span>
        </p>

        <div className="mt-9">
          <Link
            href={isAuthenticated ? '/dashboard' : '/register'}
            className="group inline-flex h-12 items-center gap-2 rounded-full border border-primary/70 bg-card/90 px-8 text-sm font-semibold text-foreground shadow-[0_0_32px_-8px_rgba(255,113,51,0.65)] transition-all hover:scale-[1.02] hover:bg-primary hover:text-primary-foreground active:scale-[0.98]"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </motion.div>
    </section>
  );
}

/* ============================================================================
 * 4. INTERACTIVE AUTO-PLAYING TUTORIAL DEMO ("HOW DEVTRACK WORKS")
 * ========================================================================== */

type ShowcaseTab = 'github' | 'desktop' | 'wrapped';

interface TutorialStep {
  title: string;
  caption: string;
}

const TUTORIAL_CONFIG: Record<
  ShowcaseTab,
  {
    label: string;
    headline: string;
    cardTitle: string;
    steps: TutorialStep[];
  }
> = {
  github: {
    label: 'GitHub',
    headline: '24/7 GitHub velocity, zero noise',
    cardTitle: 'Walkthrough: Automated Personal Repo Sync',
    steps: [
      {
        title: '1. Connect GitHub',
        caption: 'Link OAuth or PAT once — tokens stay AES-256-GCM encrypted.',
      },
      {
        title: '2. Filter Org Noise',
        caption: 'Automatically excludes organization repos so only your work counts.',
      },
      {
        title: '3. Track Velocity',
        caption: 'Live commit heatmap, PR cycle times, and streak stats update 24/7.',
      },
    ],
  },
  desktop: {
    label: 'Focus',
    headline: 'Offline-first desktop companion',
    cardTitle: 'Walkthrough: Deep-Work & Local Redaction',
    steps: [
      {
        title: '1. Pair Companion',
        caption: 'Electron companion + Chrome MV3 bridge over loopback 127.0.0.1.',
      },
      {
        title: '2. Start Focus Timer',
        caption: 'Launch a 25:00 session with floating in-app, PiP & desktop overlays.',
      },
      {
        title: '3. Local Redaction',
        caption: 'Sensitive titles are stripped locally before syncing to Focus Score.',
      },
    ],
  },
  wrapped: {
    label: 'Wrapped',
    headline: 'Your engineering year in motion',
    cardTitle: 'Walkthrough: Monthly & Yearly Wrapped',
    steps: [
      {
        title: '1. Roll Up Stats',
        caption: 'Combines commits, focus hours, streaks, and top languages.',
      },
      {
        title: '2. Play Story Deck',
        caption: 'Swipe animated recap slides and export crisp 1080×1920 PNG cards.',
      },
      {
        title: '3. Share Safely',
        caption: 'Create expiring read-only links with private repository names masked.',
      },
    ],
  },
};

const DEMO_REPOS = [
  { name: 'devtrack-monorepo', status: '24/7 synced' },
  { name: 'obsidian-ember-ui', status: 'Personal' },
  { name: 'next-edge-starter', status: 'Collaborator' },
];

export function InteractiveWorkflowDemo({
  isAuthenticated,
  signUpLabel,
  dashboardLabel,
  onSyncComplete,
}: {
  isAuthenticated: boolean;
  signUpLabel: string;
  dashboardLabel: string;
  onSyncComplete: () => void;
}) {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('github');
  const [stepIndex, setStepIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [repoFilter, setRepoFilter] = useState('');
  const [filterShakeKey, setFilterShakeKey] = useState(0);
  const [simulatingSync, setSimulatingSync] = useState(false);
  const [syncRuns, setSyncRuns] = useState(0);
  const [excludeOrgs, setExcludeOrgs] = useState(true);
  const [localRedaction, setLocalRedaction] = useState(true);
  const [maskPrivateRepos, setMaskPrivateRepos] = useState(true);

  const currentConfig = TUTORIAL_CONFIG[activeTab];
  const currentStep = currentConfig.steps[stepIndex];

  // Reset tutorial step when switching tab
  useEffect(() => {
    setStepIndex(0);
  }, [activeTab]);

  // Auto-advance guided tutorial every 3.4s when autoPlay is active
  useEffect(() => {
    if (!autoPlay || simulatingSync) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % 3);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [autoPlay, simulatingSync, activeTab]);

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
      setStepIndex(2);
      onSyncComplete();
    }, 700);
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Top Tab Controls + Play/Pause & Live Sync */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card/75 p-1">
          {(['github', 'desktop', 'wrapped'] as const).map((id) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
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
                <span className="relative z-10">{TUTORIAL_CONFIG[id].label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card/85 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            <IconSwap iconKey={autoPlay ? 'pause' : 'play'}>
              {autoPlay ? (
                <Pause className="h-3.5 w-3.5 text-primary" />
              ) : (
                <Play className="h-3.5 w-3.5 text-primary" />
              )}
            </IconSwap>
            <span>{autoPlay ? 'Auto-Demo' : 'Paused'}</span>
          </button>

          <button
            type="button"
            onClick={handleSimulateSync}
            disabled={simulatingSync}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-card/85 px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-60"
          >
            <IconSwap iconKey={simulatingSync ? 'spinning' : 'idle'}>
              <RefreshCw
                className={cn(
                  'h-3.5 w-3.5 text-primary',
                  simulatingSync && 'animate-spin',
                )}
              />
            </IconSwap>
            <TextStateSwap
              stateKey={simulatingSync ? 'syncing' : `synced-${syncRuns}`}
            >
              {simulatingSync
                ? 'Syncing...'
                : syncRuns > 0
                  ? `Synced ×${syncRuns}`
                  : 'Test Sync'}
            </TextStateSwap>
          </button>
        </div>
      </div>

      {/* Framed 3D Tilt Interactive Tutorial Container */}
      <Tilt3DCard maxTilt={2.5}>
        <div className="overflow-hidden rounded-3xl border border-primary/35 bg-gradient-to-b from-card via-card to-primary/25 p-6 shadow-2xl sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono text-lg font-bold tracking-tight text-foreground sm:text-2xl">
                  {currentConfig.headline}
                </h3>
                <span className="rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  Step {stepIndex + 1} / 3
                </span>
              </div>

              {/* Guided 3-Step Tutorial Stepper */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {currentConfig.steps.map((step, idx) => {
                  const isCurrent = idx === stepIndex;
                  return (
                    <button
                      key={step.title}
                      type="button"
                      onClick={() => {
                        setStepIndex(idx);
                        setAutoPlay(false);
                      }}
                      className={cn(
                        'relative cursor-pointer overflow-hidden rounded-xl border p-3 text-left transition-all',
                        isCurrent
                          ? 'border-primary/70 bg-primary/12 shadow-sm'
                          : 'border-border/70 bg-background/60 opacity-75 hover:opacity-100',
                      )}
                    >
                      <p
                        className={cn(
                          'font-mono text-[11px] font-bold',
                          isCurrent ? 'text-primary' : 'text-foreground',
                        )}
                      >
                        {step.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                        {step.caption}
                      </p>
                      {isCurrent && autoPlay ? (
                        <motion.span
                          key={`bar-${activeTab}-${stepIndex}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 3.3, ease: 'linear' }}
                          className="absolute right-0 bottom-0 left-0 h-[2px] origin-left bg-primary"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Live Animated Walkthrough Screen */}
              <div className="rounded-2xl border border-border bg-background/95 p-5 shadow-xl sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-foreground sm:text-sm">
                      {currentConfig.cardTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {currentStep.caption}
                    </p>
                  </div>
                  <span className="hidden rounded-md border border-border bg-elevated px-2 py-1 font-mono text-[10px] text-primary sm:inline-block">
                    LIVE DEMO
                  </span>
                </div>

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
                        <motion.div
                          animate={{
                            boxShadow:
                              stepIndex === 0
                                ? '0 0 0 1.5px rgba(255,113,51,0.7)'
                                : '0 0 0 0px rgba(255,113,51,0)',
                          }}
                          className="rounded-lg transition-shadow"
                        >
                          <ErrorShake shakeKey={filterShakeKey}>
                            <DissolveClearInput
                              value={repoFilter}
                              onChange={setRepoFilter}
                              placeholder="Filter synced repos..."
                              leadingIcon={<Search className="h-3.5 w-3.5" />}
                            />
                          </ErrorShake>
                        </motion.div>

                        {filteredDemoRepos.length === 0 ? (
                          <p className="py-2 text-center text-[11px] text-muted-foreground">
                            No matching personal repo — org repos stay excluded.
                          </p>
                        ) : (
                          filteredDemoRepos.map((repo, rIdx) => (
                            <motion.div
                              key={repo.name}
                              animate={{
                                scale: stepIndex === 2 && rIdx === 0 ? 1.015 : 1,
                                borderColor:
                                  stepIndex === 2 && rIdx === 0
                                    ? 'rgba(255,113,51,0.65)'
                                    : 'rgba(148,163,184,0.12)',
                              }}
                              className="flex items-center justify-between rounded-lg border bg-elevated/80 px-3 py-2 text-foreground"
                            >
                              <span className="flex items-center gap-2">
                                <SuccessCheck size={15} />
                                <span>{repo.name}</span>
                              </span>
                              <span className="flex items-center gap-1.5 text-[11px] text-primary">
                                <Github className="h-3 w-3" />
                                {repo.status}
                              </span>
                            </motion.div>
                          ))
                        )}

                        <motion.div
                          animate={{
                            backgroundColor:
                              stepIndex === 1
                                ? 'rgba(255,113,51,0.12)'
                                : 'rgba(0,0,0,0)',
                          }}
                          className="rounded-lg px-2 py-1.5 transition-colors"
                        >
                          <CraftCheckbox
                            checked={excludeOrgs}
                            onChange={setExcludeOrgs}
                            label="Exclude organization repos automatically"
                          />
                        </motion.div>
                      </div>
                    ) : activeTab === 'desktop' ? (
                      <div className="space-y-2.5">
                        <motion.div
                          animate={{
                            borderColor:
                              stepIndex === 0
                                ? 'rgba(56,189,248,0.7)'
                                : 'rgba(148,163,184,0.16)',
                          }}
                          className="flex items-center justify-between rounded-lg border bg-elevated/50 px-3 py-2 text-muted-foreground"
                        >
                          <span className="flex items-center gap-2 text-foreground">
                            <Monitor className="h-3.5 w-3.5 text-sky-400" />
                            Electron Bridge · 127.0.0.1:47891
                          </span>
                          <SuccessCheck size={15} />
                        </motion.div>

                        <motion.div
                          animate={{
                            scale: stepIndex === 1 ? 1.015 : 1,
                            borderColor:
                              stepIndex === 1
                                ? 'rgba(255,113,51,0.75)'
                                : 'rgba(148,163,184,0.16)',
                          }}
                          className="flex items-center justify-between rounded-lg border bg-elevated px-3 py-2.5"
                        >
                          <span className="flex items-center gap-2 text-foreground">
                            <Timer className="h-3.5 w-3.5 text-primary" />
                            Deep Work ·{' '}
                            <NumberPopIn value={25 + syncRuns - stepIndex} />:
                            {stepIndex === 1 ? '42' : '00'}
                          </span>
                          <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">
                            PiP OVERLAY ACTIVE
                          </span>
                        </motion.div>

                        <motion.div
                          animate={{
                            backgroundColor:
                              stepIndex === 2
                                ? 'rgba(255,113,51,0.12)'
                                : 'rgba(0,0,0,0)',
                          }}
                          className="rounded-lg px-2 py-1.5"
                        >
                          <CraftCheckbox
                            checked={localRedaction}
                            onChange={setLocalRedaction}
                            label="Redact password managers & banking titles locally"
                          />
                        </motion.div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <motion.div
                          animate={{
                            scale: stepIndex === 0 ? 1.015 : 1,
                          }}
                          className="flex items-center justify-between rounded-lg bg-primary/15 px-3 py-2"
                        >
                          <span className="flex items-center gap-2 text-foreground">
                            <Flame className="h-3.5 w-3.5 text-primary" />
                            Focus Score ·{' '}
                            <NumberPopIn
                              value={Math.min(100, 90 + syncRuns + stepIndex * 2)}
                            />{' '}
                            / 100
                          </span>
                          <span className="text-[11px] text-primary">+14% MoM</span>
                        </motion.div>

                        <motion.div
                          animate={{
                            scale: stepIndex === 1 ? 1.015 : 1,
                          }}
                          className="grid grid-cols-3 gap-2 text-center"
                        >
                          <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                            <p className="text-sm font-bold text-foreground">
                              <NumberPopIn value={412 + syncRuns * 3 + stepIndex} />
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              Commits
                            </p>
                          </div>
                          <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                            <p className="text-sm font-bold text-foreground">
                              <NumberPopIn value={`${28 + syncRuns}d`} />
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              Streak
                            </p>
                          </div>
                          <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                            <p className="text-sm font-bold text-foreground">
                              1080p
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              PNG Card
                            </p>
                          </div>
                        </motion.div>

                        <motion.div
                          animate={{
                            backgroundColor:
                              stepIndex === 2
                                ? 'rgba(255,113,51,0.12)'
                                : 'rgba(0,0,0,0)',
                          }}
                          className="rounded-lg px-2 py-1.5"
                        >
                          <CraftCheckbox
                            checked={maskPrivateRepos}
                            onChange={setMaskPrivateRepos}
                            label="Mask private repo names on public share links"
                          />
                        </motion.div>
                      </div>
                    )}
                  </div>
                </SkeletonReveal>

                <div className="mt-5 flex items-center justify-between">
                  <Link href={isAuthenticated ? '/dashboard' : '/login'}>
                    <LearnMoreHover>Try it live</LearnMoreHover>
                  </Link>
                  <Link
                    href={isAuthenticated ? '/dashboard' : '/register'}
                    className="rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                  >
                    {isAuthenticated ? dashboardLabel : signUpLabel}
                  </Link>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </Tilt3DCard>
    </div>
  );
}
