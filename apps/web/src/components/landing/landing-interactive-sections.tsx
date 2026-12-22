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

function PillarLayer({
  stage,
  index,
  progress,
  isActive,
}: {
  stage: PillarStage;
  index: number;
  progress: ReturnType<typeof useSpring>;
  isActive: boolean;
}) {
  const BadgeIcon = stage.badgeIcon;

  // Continuous, overlapping GPU-only opacity & translateY curves across [0..1]
  const opacity = useTransform(
    progress,
    index === 0
      ? [0, 0.24, 0.36]
      : index === 1
        ? [0.24, 0.36, 0.62, 0.74]
        : [0.62, 0.74, 1],
    index === 0 ? [1, 1, 0] : index === 1 ? [0, 1, 1, 0] : [0, 1, 1],
  );

  const y = useTransform(
    progress,
    index === 0
      ? [0, 0.24, 0.38]
      : index === 1
        ? [0.22, 0.36, 0.62, 0.76]
        : [0.6, 0.74, 1],
    index === 0 ? [0, 0, -44] : index === 1 ? [44, 0, 0, -44] : [44, 0, 0],
  );

  const scale = useTransform(
    progress,
    index === 0
      ? [0, 0.24, 0.38]
      : index === 1
        ? [0.22, 0.36, 0.62, 0.76]
        : [0.6, 0.74, 1],
    index === 0 ? [1, 1, 0.97] : index === 1 ? [0.97, 1, 1, 0.97] : [0.97, 1, 1],
  );

  return (
    <motion.div
      style={{ opacity, y, scale }}
      aria-hidden={!isActive}
      className={cn(
        'col-start-1 row-start-1 w-full space-y-5 will-change-transform sm:space-y-10',
        isActive ? 'pointer-events-auto z-20' : 'pointer-events-none z-10',
      )}
    >
      <div className="space-y-2.5 sm:space-y-3.5">
        <div className="flex items-center gap-3 font-mono text-[11px] text-white/60 sm:text-xs">
          <span>
            {stage.step} / 0{PILLAR_STAGES.length}
          </span>
          <span className="h-px w-8 bg-white/25 sm:w-10" />
          <span className="uppercase tracking-[0.18em]">Scroll to explore</span>
        </div>
        <h2
          className={cn(
            'font-mono text-2xl font-bold tracking-tight sm:text-5xl',
            stage.titleColor,
          )}
        >
          {stage.title}
        </h2>
        <p
          className={cn(
            'max-w-2xl font-mono text-xs leading-relaxed sm:text-base',
            stage.subtitleColor,
          )}
        >
          {stage.subtitle}
        </p>
        <div className="pt-0.5 sm:pt-1">
          <span
            className={cn(
              'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-[10px] font-bold tracking-widest uppercase sm:px-4 sm:py-2 sm:text-[11px]',
              stage.badgeClass,
            )}
          >
            <BadgeIcon className="h-3.5 w-3.5" />
            {stage.badgeText}
          </span>
        </div>
      </div>

      <div
        className={cn(
          'grid grid-cols-1 items-center gap-5 rounded-2xl border p-4 shadow-2xl md:grid-cols-2 sm:gap-8 sm:p-10',
          stage.cardBgClass,
        )}
      >
        <div className="space-y-3 sm:space-y-4">
          <h3 className="font-mono text-base font-bold text-white sm:text-xl">
            {stage.cardTitle}
          </h3>
          <p className="font-mono text-xs leading-relaxed text-white/80 sm:text-sm">
            {stage.cardBody}
          </p>
          <Link href={stage.ctaHref} className="inline-block pt-0.5 sm:pt-1">
            <LearnMoreHover className={stage.ctaColor}>
              {stage.ctaLabel}
            </LearnMoreHover>
          </Link>
        </div>
        <div className="flex justify-center md:justify-end">
          <Tilt3DCard maxTilt={5}>{stage.art}</Tilt3DCard>
        </div>
      </div>
    </motion.div>
  );
}

export function StickyPillarsShowcase() {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  // Spring-damped scroll progress for silky-smooth momentum interpolation
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    mass: 0.4,
    restDelta: 0.0005,
  });

  // Continuous GPU background atmosphere cross-fades
  const bg1Opacity = useTransform(smoothProgress, [0.22, 0.38, 0.62, 0.76], [0, 1, 1, 0]);
  const bg2Opacity = useTransform(smoothProgress, [0.6, 0.76, 1], [0, 1, 1]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const idx = latest < 0.33 ? 0 : latest < 0.68 ? 1 : 2;
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  });

  const jumpToStage = (idx: number) => {
    const el = runwayRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetProgress = idx === 0 ? 0.02 : idx === 1 ? 0.5 : 0.96;
    window.scrollTo({
      top: docTop + scrollable * targetProgress,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="features"
      ref={runwayRef}
      className="relative h-[240vh] w-full border-b border-border/50 sm:h-[280vh]"
    >
      {/* Anchor target for #privacy smooth nav link */}
      <div id="privacy" className="pointer-events-none absolute top-[68%] h-1 w-1" />

      {/* Pinned single-screen viewport stage — GPU-only transforms, zero mount/unmount jank */}
      <div className="sticky top-0 flex min-h-dvh w-full items-center overflow-hidden text-white">
        {/* Base Layer 0 (Ember) + GPU opacity-blended Layers 1 (Cobalt) & 2 (Violet) */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 bg-gradient-to-b',
            PILLAR_STAGES[0].bgClass,
          )}
        />
        <motion.div
          aria-hidden="true"
          style={{ opacity: bg1Opacity }}
          className={cn(
            'pointer-events-none absolute inset-0 bg-gradient-to-b will-change-[opacity]',
            PILLAR_STAGES[1].bgClass,
          )}
        />
        <motion.div
          aria-hidden="true"
          style={{ opacity: bg2Opacity }}
          className={cn(
            'pointer-events-none absolute inset-0 bg-gradient-to-b will-change-[opacity]',
            PILLAR_STAGES[2].bgClass,
          )}
        />
        <div
          aria-hidden="true"
          className="devtrack-dot-matrix pointer-events-none absolute inset-0 opacity-22"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-18 sm:flex-row sm:items-center sm:gap-6 sm:px-6 sm:py-12 lg:px-8">
          {/* Mobile horizontal stage switcher pills */}
          <div className="flex items-center justify-center gap-2 sm:hidden">
            {PILLAR_STAGES.map((stage, idx) => {
              const active = activeIndex === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => jumpToStage(idx)}
                  aria-label={`Jump to ${stage.title}`}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold transition-all',
                    active
                      ? 'border-primary/70 bg-primary/20 text-white'
                      : 'border-white/15 bg-white/5 text-white/55',
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      active ? 'bg-primary' : 'bg-white/35',
                    )}
                  />
                  {stage.step}
                </button>
              );
            })}
          </div>

          {/* All 3 pillar layers stacked in a single CSS grid cell and driven by GPU spring progress */}
          <div className="grid w-full flex-1 grid-cols-1">
            {PILLAR_STAGES.map((stage, idx) => (
              <PillarLayer
                key={stage.id}
                stage={stage}
                index={idx}
                progress={smoothProgress}
                isActive={activeIndex === idx}
              />
            ))}
          </div>

          {/* Right-side vertical stage rail + continuous smooth progress bar */}
          <div className="hidden flex-col items-center gap-3 sm:flex">
            <div className="relative mb-1 h-16 w-1 overflow-hidden rounded-full bg-white/15">
              <motion.div
                style={{ scaleY: smoothProgress, transformOrigin: 'top center' }}
                className="h-full w-full rounded-full bg-gradient-to-b from-amber-400 via-sky-400 to-violet-400"
              />
            </div>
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
                        ? 'h-9 bg-primary shadow-[0_0_12px_rgba(255,113,51,0.8)]'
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
      className="h-[250px] w-full sm:h-[300px]"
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
      className="relative overflow-hidden px-4 py-24 text-center sm:px-6 sm:py-36"
    >
      {/* Scroll-driven horizontal lamp bar + volumetric downward beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/2 flex -translate-x-1/2 flex-col items-center sm:top-14"
      >
        <motion.div
          style={{ scaleX: barScaleX, opacity: barOpacity }}
          className="h-[3px] w-56 origin-center rounded-full bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_28px_6px_rgba(255,113,51,0.85)] sm:w-96"
        />
        <motion.div
          style={{
            opacity: beamOpacity,
            scaleY: beamScaleY,
            transformOrigin: 'top center',
          }}
          className="h-52 w-[300px] -translate-y-0.5 bg-gradient-to-b from-primary/45 via-primary/14 to-transparent [clip-path:polygon(20%_0%,80%_0%,100%_100%,0%_100%)] blur-xl sm:h-64 sm:w-[640px]"
        />
      </div>

      <motion.div
        style={{ opacity: contentOpacity, y: contentY }}
        className="relative z-10 mx-auto max-w-2xl pt-16 sm:pt-20"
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
    route: string;
    headline: string;
    cardTitle: string;
    steps: TutorialStep[];
  }
> = {
  github: {
    label: 'GitHub',
    route: 'devtrack.app/repositories',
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
    route: 'devtrack.app/focus-sessions',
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
    route: 'devtrack.app/wrapped/monthly',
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
  { name: 'devtrack-monorepo', status: '24/7 synced', isOrg: false },
  { name: 'obsidian-ember-ui', status: 'Personal', isOrg: false },
  { name: 'next-edge-starter', status: 'Collaborator', isOrg: false },
  { name: 'corp-org/internal-portal', status: 'Organization', isOrg: true },
];

const HEATMAP_CELLS = [
  0, 1, 2, 1, 3, 2, 4, 3, 1, 2, 4, 3, 2, 1,
  1, 3, 4, 2, 1, 3, 4, 4, 2, 3, 4, 3, 1, 2,
  2, 4, 3, 3, 2, 4, 3, 2, 4, 4, 3, 2, 3, 4,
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
  const [timerSeconds, setTimerSeconds] = useState(25 * 60 - 18);

  const currentConfig = TUTORIAL_CONFIG[activeTab];
  const currentStep = currentConfig.steps[stepIndex];

  useEffect(() => {
    setStepIndex(0);
  }, [activeTab]);

  // Live 1s ticking countdown when viewing Focus -> Step 2 (Timer)
  useEffect(() => {
    if (activeTab !== 'desktop' || stepIndex !== 1) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((s) => (s > 60 ? s - 1 : 25 * 60));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTab, stepIndex]);

  // Auto-advance guided tutorial every 4.2s when autoPlay is active
  useEffect(() => {
    if (!autoPlay || simulatingSync) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % 3);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [autoPlay, simulatingSync, activeTab]);

  const filteredDemoRepos = useMemo(() => {
    const q = repoFilter.trim().toLowerCase();
    return DEMO_REPOS.filter((r) => {
      if (excludeOrgs && r.isOrg) return false;
      if (!q) return true;
      return r.name.toLowerCase().includes(q);
    });
  }, [repoFilter, excludeOrgs]);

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

  const formattedTimer = `${String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:${String(
    timerSeconds % 60,
  ).padStart(2, '0')}`;

  return (
    <div className="mx-auto max-w-4xl">
      {/* Top Tab Controls + Play/Pause & Live Sync */}
      <div className="mb-5 flex flex-col gap-2.5 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="flex w-full items-center gap-1 rounded-xl border border-border bg-card/75 p-1 sm:w-auto sm:gap-1.5">
          {(['github', 'desktop', 'wrapped'] as const).map((id) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={cn(
                  'relative flex-1 cursor-pointer rounded-lg px-3 py-2 text-center text-xs font-semibold whitespace-nowrap transition-colors sm:flex-none sm:px-4 sm:text-sm',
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

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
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
      <Tilt3DCard maxTilt={2}>
        <div className="overflow-hidden rounded-2xl border border-primary/35 bg-gradient-to-b from-card via-card to-primary/25 p-3.5 shadow-2xl sm:rounded-3xl sm:p-8">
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
                <span className="rounded-full border border-primary/40 bg-primary/15 px-3 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  Step {stepIndex + 1} / 3
                </span>
              </div>

              {/* Guided 3-Step Tutorial Stepper */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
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
                        'relative cursor-pointer overflow-hidden rounded-xl border p-3.5 text-left transition-all',
                        isCurrent
                          ? 'border-primary/75 bg-primary/12 shadow-sm'
                          : 'border-border/70 bg-background/60 opacity-70 hover:opacity-100',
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
                          transition={{ duration: 4.1, ease: 'linear' }}
                          className="absolute right-0 bottom-0 left-0 h-[2px] origin-left bg-primary"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Realistic App Window Simulator */}
              <div className="overflow-hidden rounded-2xl border border-border bg-background/95 shadow-2xl">
                {/* Window Chrome Header */}
                <div className="flex items-center justify-between gap-2 border-b border-border bg-card/85 px-3 py-2.5 sm:px-4">
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  </div>
                  <div className="min-w-0 max-w-[165px] truncate rounded-md border border-border/80 bg-background/80 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:max-w-none sm:px-3">
                    {currentConfig.route}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-semibold text-primary">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                    LIVE
                  </span>
                </div>

                {/* Live Step-Animated Stage Body */}
                <div className="p-3.5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-foreground sm:text-sm">
                        {currentStep.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {currentStep.caption}
                      </p>
                    </div>
                  </div>

                  <SkeletonReveal
                    loading={simulatingSync}
                    skeleton={
                      <div className="space-y-2.5 rounded-xl border border-border bg-card p-4">
                        <OrganicShimmer className="h-10 w-full" />
                        <OrganicShimmer className="h-10 w-5/6" />
                        <OrganicShimmer className="h-10 w-4/6" />
                      </div>
                    }
                  >
                    <div className="min-h-[215px] rounded-xl border border-border bg-card p-4 font-mono text-xs">
                      <AnimatePresence mode="wait">
                        {/* ==================== GITHUB STEPS ==================== */}
                        {activeTab === 'github' && stepIndex === 0 ? (
                          <motion.div
                            key="gh-0"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="space-y-3"
                          >
                            <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary/10 px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20 text-primary">
                                  <Github className="h-5 w-5" />
                                </div>
                                <div>
                                  <p className="font-semibold text-foreground">
                                    GitHub OAuth / PAT Handshake
                                  </p>
                                  <p className="text-[11px] text-muted-foreground">
                                    Scopes: read:user · repo (AES-256-GCM keyring)
                                  </p>
                                </div>
                              </div>
                              <SuccessCheck size={18} />
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <div className="rounded-lg border border-border/80 bg-elevated/60 p-3">
                                <p className="text-[10px] text-muted-foreground uppercase">
                                  Encrypted Ciphertext
                                </p>
                                <p className="mt-1 truncate text-[11px] text-primary">
                                  kid:v2:9f8a4c•••e71b
                                </p>
                              </div>
                              <div className="rounded-lg border border-border/80 bg-elevated/60 p-3">
                                <p className="text-[10px] text-muted-foreground uppercase">
                                  Sync Lock Status
                                </p>
                                <p className="mt-1 text-[11px] text-emerald-400">
                                  MongoDB TTL Lease Ready
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        ) : activeTab === 'github' && stepIndex === 1 ? (
                          <motion.div
                            key="gh-1"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="space-y-2.5"
                          >
                            <ErrorShake shakeKey={filterShakeKey}>
                              <DissolveClearInput
                                value={repoFilter}
                                onChange={setRepoFilter}
                                placeholder="Try filtering personal repos..."
                                leadingIcon={<Search className="h-3.5 w-3.5" />}
                              />
                            </ErrorShake>

                            <div className="space-y-1.5">
                              {filteredDemoRepos.map((repo) => (
                                <motion.div
                                  layout
                                  key={repo.name}
                                  className={cn(
                                    'flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 sm:px-3',
                                    repo.isOrg
                                      ? 'border-rose-500/35 bg-rose-500/10 text-rose-300'
                                      : 'border-border/60 bg-elevated/75 text-foreground',
                                  )}
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    {repo.isOrg ? (
                                      <Lock className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                                    ) : (
                                      <SuccessCheck size={14} />
                                    )}
                                    <span className="truncate">{repo.name}</span>
                                  </span>
                                  <span className="shrink-0 text-[10px] whitespace-nowrap text-primary">
                                    {repo.status}
                                  </span>
                                </motion.div>
                              ))}
                            </div>

                            <CraftCheckbox
                              checked={excludeOrgs}
                              onChange={setExcludeOrgs}
                              label="Exclude organization repos automatically"
                            />
                          </motion.div>
                        ) : activeTab === 'github' && stepIndex === 2 ? (
                          <motion.div
                            key="gh-2"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="space-y-3"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-foreground">
                                Contribution Velocity Heatmap
                              </span>
                              <span className="text-primary">
                                Avg PR Cycle: 2.4h
                              </span>
                            </div>
                            <div className="grid grid-cols-7 gap-1.5 rounded-lg border border-border/70 bg-elevated/40 p-2.5 sm:grid-cols-14 sm:p-3">
                              {HEATMAP_CELLS.map((level, i) => (
                                <motion.span
                                  key={i}
                                  initial={{ scale: 0.4, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  transition={{
                                    duration: 0.25,
                                    delay: i * 0.012,
                                  }}
                                  className={cn(
                                    'aspect-square rounded-[3px]',
                                    level === 0 && 'bg-border/60',
                                    level === 1 && 'bg-primary/25',
                                    level === 2 && 'bg-primary/45',
                                    level === 3 && 'bg-primary/75',
                                    level === 4 && 'bg-primary shadow-[0_0_8px_rgba(255,113,51,0.55)]',
                                  )}
                                />
                              ))}
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                                <p className="text-sm font-bold text-foreground">
                                  <NumberPopIn value={412 + syncRuns * 3} />
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  Commits
                                </p>
                              </div>
                              <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                                <p className="text-sm font-bold text-emerald-400">
                                  96%
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  Merge Rate
                                </p>
                              </div>
                              <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                                <p className="text-sm font-bold text-primary">
                                  <NumberPopIn value={`${28 + syncRuns}d`} />
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  Streak
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        ) : /* ==================== FOCUS STEPS ==================== */
                        activeTab === 'desktop' && stepIndex === 0 ? (
                          <motion.div
                            key="dt-0"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="space-y-3"
                          >
                            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-3">
                              <div className="rounded-xl border border-sky-400/35 bg-sky-500/10 p-3 text-center">
                                <Monitor className="mx-auto h-6 w-6 text-sky-400" />
                                <p className="mt-1.5 text-[11px] font-semibold text-foreground">
                                  Electron Companion
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  Win32 Active Window
                                </p>
                              </div>
                              <div className="flex flex-col items-center justify-center gap-1">
                                <motion.div
                                  animate={{ x: [-6, 6, -6] }}
                                  transition={{ duration: 1.6, repeat: Infinity }}
                                  className="rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 text-[10px] font-semibold text-primary"
                                >
                                  127.0.0.1:47891
                                </motion.div>
                                <span className="text-[10px] text-muted-foreground">
                                  DPAPI Bridge Secret
                                </span>
                              </div>
                              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 text-center">
                                <ShieldCheck className="mx-auto h-6 w-6 text-emerald-400" />
                                <p className="mt-1.5 text-[11px] font-semibold text-foreground">
                                  Chrome / Edge MV3
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  Allow-listed Hosts Only
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-border/70 bg-elevated/60 px-3 py-2 text-[11px]">
                              <span className="text-muted-foreground">
                                Offline SQLite/Disk Queue
                              </span>
                              <span className="text-emerald-400">
                                Connected · 0 pending batches
                              </span>
                            </div>
                          </motion.div>
                        ) : activeTab === 'desktop' && stepIndex === 1 ? (
                          <motion.div
                            key="dt-1"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="flex flex-col items-center justify-between gap-4 sm:flex-row"
                          >
                            <div className="flex items-center gap-4">
                              <div className="relative flex h-24 w-24 items-center justify-center">
                                <svg
                                  viewBox="0 0 100 100"
                                  className="h-full w-full -rotate-90"
                                >
                                  <circle
                                    cx="50"
                                    cy="50"
                                    r="42"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="6"
                                    className="text-border"
                                  />
                                  <motion.circle
                                    cx="50"
                                    cy="50"
                                    r="42"
                                    fill="none"
                                    stroke="#FF7133"
                                    strokeWidth="6"
                                    strokeLinecap="round"
                                    strokeDasharray="264"
                                    initial={{ strokeDashoffset: 110 }}
                                    animate={{ strokeDashoffset: 48 }}
                                    transition={{ duration: 1.4, ease: 'easeOut' }}
                                  />
                                </svg>
                                <span className="absolute font-mono text-base font-bold text-foreground">
                                  {formattedTimer}
                                </span>
                              </div>

                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                                  <Timer className="h-3 w-3" />
                                  DEEP WORK ACTIVE
                                </span>
                                <p className="text-sm font-bold text-foreground">
                                  Floating PiP + Desktop Overlay
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  Stays visible across browser tabs and VS Code.
                                </p>
                              </div>
                            </div>

                            <motion.div
                              animate={{ y: [0, -5, 0] }}
                              transition={{ duration: 2.4, repeat: Infinity }}
                              className="w-full rounded-xl border border-primary/50 bg-background/90 p-3 shadow-lg shadow-primary/15 sm:w-44"
                            >
                              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                                <span>PiP Widget</span>
                                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                              </div>
                              <p className="mt-1 font-mono text-lg font-bold text-primary">
                                {formattedTimer}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                Refactoring API auth
                              </p>
                            </motion.div>
                          </motion.div>
                        ) : activeTab === 'desktop' && stepIndex === 2 ? (
                          <motion.div
                            key="dt-2"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="space-y-2.5"
                          >
                            <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                              <span className="text-foreground">
                                VS Code — devtrack-monorepo
                              </span>
                              <span className="text-[10px] text-emerald-400">
                                Productive · +42m
                              </span>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2">
                              <span className="flex items-center gap-2 text-foreground">
                                <Lock className="h-3.5 w-3.5 text-amber-400" />
                                {localRedaction
                                  ? '████████████ [DROPPED LOCALLY]'
                                  : '1Password — Personal Vault'}
                              </span>
                              <span className="text-[10px] text-amber-300">
                                {localRedaction ? 'Never Synced' : 'Visible'}
                              </span>
                            </div>
                            <CraftCheckbox
                              checked={localRedaction}
                              onChange={setLocalRedaction}
                              label="Redact password managers & banking windows locally"
                            />
                          </motion.div>
                        ) : /* ==================== WRAPPED STEPS ==================== */
                        activeTab === 'wrapped' && stepIndex === 0 ? (
                          <motion.div
                            key="wr-0"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="space-y-3"
                          >
                            {[
                              { label: 'Focus Score', val: `${Math.min(100, 92 + syncRuns)} / 100`, pct: 92 },
                              { label: 'Deep Work Time', val: '68h 20m', pct: 84 },
                              { label: 'Commit Consistency', val: '28-day streak', pct: 78 },
                            ].map((row, idx) => (
                              <div key={row.label} className="space-y-1">
                                <div className="flex justify-between text-[11px]">
                                  <span className="text-muted-foreground">
                                    {row.label}
                                  </span>
                                  <span className="font-bold text-foreground">
                                    {row.val}
                                  </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-elevated">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${row.pct}%` }}
                                    transition={{ duration: 0.7, delay: idx * 0.12 }}
                                    className="h-full rounded-full bg-gradient-to-r from-primary to-amber-400"
                                  />
                                </div>
                              </div>
                            ))}
                          </motion.div>
                        ) : activeTab === 'wrapped' && stepIndex === 1 ? (
                          <motion.div
                            key="wr-1"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="flex flex-col items-center justify-between gap-4 rounded-xl border border-primary/40 bg-gradient-to-br from-primary/20 via-card to-background p-4 sm:flex-row"
                          >
                            <div className="space-y-2">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                                <Flame className="h-3 w-3" />
                                DECEMBER WRAPPED
                              </span>
                              <p className="text-base font-bold text-foreground">
                                412 Commits · Top Stack TypeScript
                              </p>
                              <div className="flex gap-2 text-[10px] text-muted-foreground">
                                <span>TS 64%</span>
                                <span>·</span>
                                <span>Python 22%</span>
                                <span>·</span>
                                <span>Go 14%</span>
                              </div>
                            </div>
                            <span className="rounded-lg border border-primary/50 bg-background/80 px-3 py-1.5 text-[11px] font-semibold text-primary">
                              Export 1080×1920 PNG
                            </span>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="wr-2"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.28 }}
                            className="space-y-3"
                          >
                            <div className="flex items-center justify-between rounded-lg border border-border/80 bg-elevated/70 px-3 py-2.5">
                              <span className="flex items-center gap-2 text-foreground">
                                <Lock className="h-3.5 w-3.5 text-primary" />
                                {maskPrivateRepos
                                  ? 'Private Repo #1 (Masked)'
                                  : 'client-secret-api'}
                              </span>
                              <span className="text-[10px] text-emerald-400">
                                14-day expiring link
                              </span>
                            </div>
                            <CraftCheckbox
                              checked={maskPrivateRepos}
                              onChange={setMaskPrivateRepos}
                              label="Mask private repo names on public share links"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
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
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </Tilt3DCard>
    </div>
  );
}
