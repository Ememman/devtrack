'use client';

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  Cpu,
  Flame,
  GitCommitHorizontal,
  Layers,
  Lock,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Timer,
  Wrench,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { GitHubIcon as Github } from '@/components/shared/brand-icons';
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
import { useI18n } from '@/providers/i18n-provider';
import {
  BarsMosaicArt,
  BracketsMosaicArt,
  FocusMatrixArt,
  PrivacyBarsArt,
  PulseGridArt,
  QueueBlocksArt,
  ShieldMosaicArt,
  VaultGridArt,
  VelocityMosaicArt,
} from './landing-art';

/* ============================================================================
 * 0. BI-DIRECTIONAL SCROLL REVEAL / CLOSE WRAPPER (DOWN & UP)
 * ========================================================================== */

export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 26,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale: 0.975 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.18 }}
      transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Continuous scroll-driven reveal & fade wrapper:
 * - Scrolling down smoothly fades exiting sections out (`opacity`, `y`, `scale`).
 * - Scrolling back up smoothly reveals sections back into focus.
 * - Respects `prefers-reduced-motion` for WCAG 2.1 AA accessibility.
 */
export function ScrollStage({
  children,
  className,
  variant = 'section',
}: {
  children: ReactNode;
  className?: string;
  variant?: 'hero' | 'section';
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: variant === 'hero' ? ['start start', 'end start'] : ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.25,
  });

  const opacity = useTransform(
    smoothProgress,
    variant === 'hero' ? [0, 0.2, 0.9] : [0, 0.16, 0.82, 1],
    variant === 'hero' ? [1, 1, 0] : [0, 1, 1, 0],
  );

  const y = useTransform(
    smoothProgress,
    variant === 'hero' ? [0, 0.2, 0.9] : [0, 0.16, 0.82, 1],
    variant === 'hero' ? [0, 0, -36] : [32, 0, 0, -32],
  );

  const scale = useTransform(
    smoothProgress,
    variant === 'hero' ? [0, 0.2, 0.9] : [0, 0.16, 0.82, 1],
    variant === 'hero' ? [1, 1, 0.965] : [0.97, 1, 1, 0.97],
  );

  return (
    <div ref={containerRef} className={className}>
      <motion.div
        style={prefersReducedMotion ? undefined : { opacity, y, scale }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ============================================================================
 * 1. NATIVE SMOOTH STICKY-SCROLL PILLARS (ZERO LAG, NO SCROLL INDICATOR)
 * ========================================================================== */

interface PillarFeatureItem {
  id: string;
  titleKey: string;
  descriptionKey: string;
  ctaLabelKey: string;
  ctaHref: string;
  art: ReactNode;
}

interface PillarBand {
  id: string;
  bgClass: string;
  titleKey: string;
  titleColor: string;
  subtitleKey: string;
  subtitleColor: string;
  badgeTextKey: string;
  badgeClass: string;
  badgeIcon: typeof GitCommitHorizontal;
  cardBgClass: string;
  activeStepClass: string;
  activeBorderClass: string;
  artGlowClass: string;
  dotActiveClass: string;
  ctaColor: string;
  features: PillarFeatureItem[];
}

const PILLAR_BANDS: PillarBand[] = [
  {
    id: 'discipline',
    bgClass:
      'from-[#FFF8F4] via-[#FFF1E8] to-[#FFE7D8] dark:from-[#2A0A08] dark:via-[#1B0605] dark:to-[#0D0506]',
    titleKey: 'landingExtra.pillars.discipline.title',
    titleColor: 'text-[#B53808] dark:text-amber-300',
    subtitleKey: 'landingExtra.pillars.discipline.subtitle',
    subtitleColor: 'text-[#6E3B23] dark:text-orange-200/85',
    badgeTextKey: 'landingExtra.pillars.discipline.badge',
    badgeClass:
      'border-orange-500/30 bg-orange-500/12 text-[#A63206] dark:border-amber-400/40 dark:bg-linear-to-r dark:from-amber-500/80 dark:to-orange-700/80 dark:text-white dark:shadow-md',
    badgeIcon: GitCommitHorizontal,
    cardBgClass:
      'border-orange-500/20 bg-white/85 shadow-orange-950/8 backdrop-blur-md dark:border-orange-500/20 dark:bg-black/45 dark:shadow-black/50',
    activeStepClass:
      'border-orange-500/35 bg-orange-500/12 text-[#B53808] dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300',
    activeBorderClass: 'border-orange-500 dark:border-amber-400',
    artGlowClass: 'bg-orange-400/25 dark:bg-orange-500/25',
    dotActiveClass: 'bg-[#CC410B] dark:bg-amber-300',
    ctaColor: 'text-[#B53808] dark:text-amber-300',
    features: [
      {
        id: 'gh-sync',
        titleKey: 'landingExtra.pillars.discipline.ghSyncTitle',
        descriptionKey: 'landingExtra.pillars.discipline.ghSyncDesc',
        ctaLabelKey: 'landingExtra.pillars.discipline.ghSyncCta',
        ctaHref: '/register',
        art: <VelocityMosaicArt />,
      },
      {
        id: 'gh-personal',
        titleKey: 'landingExtra.pillars.discipline.ghPersonalTitle',
        descriptionKey: 'landingExtra.pillars.discipline.ghPersonalDesc',
        ctaLabelKey: 'landingExtra.pillars.discipline.ghPersonalCta',
        ctaHref: '/register',
        art: <BracketsMosaicArt />,
      },
      {
        id: 'gh-metrics',
        titleKey: 'landingExtra.pillars.discipline.ghMetricsTitle',
        descriptionKey: 'landingExtra.pillars.discipline.ghMetricsDesc',
        ctaLabelKey: 'landingExtra.pillars.discipline.ghMetricsCta',
        ctaHref: '/register',
        art: <BarsMosaicArt />,
      },
    ],
  },
  {
    id: 'clarity',
    bgClass:
      'from-[#F3F9FF] via-[#E9F4FF] to-[#DFEEFF] dark:from-[#071535] dark:via-[#061028] dark:to-[#070B14]',
    titleKey: 'landingExtra.pillars.clarity.title',
    titleColor: 'text-[#0369A1] dark:text-sky-400',
    subtitleKey: 'landingExtra.pillars.clarity.subtitle',
    subtitleColor: 'text-[#1E4B6E] dark:text-sky-200/85',
    badgeTextKey: 'landingExtra.pillars.clarity.badge',
    badgeClass:
      'border-sky-500/30 bg-sky-500/12 text-[#0369A1] dark:border-sky-400/40 dark:bg-sky-600/80 dark:text-white dark:shadow-md dark:shadow-sky-500/25',
    badgeIcon: Cpu,
    cardBgClass:
      'border-sky-500/20 bg-white/85 shadow-sky-950/8 backdrop-blur-md dark:border-sky-400/20 dark:bg-[#0B1D46]/80 dark:shadow-black/50',
    activeStepClass:
      'border-sky-500/35 bg-sky-500/12 text-[#0369A1] dark:border-sky-400/40 dark:bg-sky-400/15 dark:text-sky-300',
    activeBorderClass: 'border-sky-500 dark:border-sky-400',
    artGlowClass: 'bg-sky-400/25 dark:bg-sky-400/25',
    dotActiveClass: 'bg-[#0284C7] dark:bg-sky-400',
    ctaColor: 'text-[#0369A1] dark:text-sky-300',
    features: [
      {
        id: 'focus-companion',
        titleKey: 'landingExtra.pillars.clarity.companionTitle',
        descriptionKey: 'landingExtra.pillars.clarity.companionDesc',
        ctaLabelKey: 'landingExtra.pillars.clarity.companionCta',
        ctaHref: '/register',
        art: <FocusMatrixArt />,
      },
      {
        id: 'focus-timer',
        titleKey: 'landingExtra.pillars.clarity.timerTitle',
        descriptionKey: 'landingExtra.pillars.clarity.timerDesc',
        ctaLabelKey: 'landingExtra.pillars.clarity.timerCta',
        ctaHref: '/register',
        art: <PulseGridArt />,
      },
      {
        id: 'focus-queue',
        titleKey: 'landingExtra.pillars.clarity.queueTitle',
        descriptionKey: 'landingExtra.pillars.clarity.queueDesc',
        ctaLabelKey: 'landingExtra.pillars.clarity.queueCta',
        ctaHref: '/register',
        art: <QueueBlocksArt />,
      },
    ],
  },
  {
    id: 'privacy',
    bgClass:
      'from-[#F8F5FF] via-[#F2ECFF] to-[#EBE2FF] dark:from-[#230B3F] dark:via-[#170829] dark:to-[#0A0812]',
    titleKey: 'landingExtra.pillars.privacy.title',
    titleColor: 'text-[#6D28D9] dark:text-violet-300',
    subtitleKey: 'landingExtra.pillars.privacy.subtitle',
    subtitleColor: 'text-[#4C2F7A] dark:text-violet-200/85',
    badgeTextKey: 'landingExtra.pillars.privacy.badge',
    badgeClass:
      'border-violet-500/30 bg-violet-500/12 text-[#6D28D9] dark:border-violet-400/40 dark:bg-violet-950/85 dark:text-violet-100',
    badgeIcon: ShieldCheck,
    cardBgClass:
      'border-violet-500/20 bg-white/85 shadow-violet-950/8 backdrop-blur-md dark:border-violet-400/20 dark:bg-[#2E0F54]/80 dark:shadow-black/50',
    activeStepClass:
      'border-violet-500/35 bg-violet-500/12 text-[#6D28D9] dark:border-violet-400/40 dark:bg-violet-400/15 dark:text-violet-300',
    activeBorderClass: 'border-violet-500 dark:border-violet-400',
    artGlowClass: 'bg-violet-400/25 dark:bg-violet-400/25',
    dotActiveClass: 'bg-[#7C3AED] dark:bg-violet-300',
    ctaColor: 'text-[#6D28D9] dark:text-violet-300',
    features: [
      {
        id: 'priv-redact',
        titleKey: 'landingExtra.pillars.privacy.redactTitle',
        descriptionKey: 'landingExtra.pillars.privacy.redactDesc',
        ctaLabelKey: 'landingExtra.pillars.privacy.redactCta',
        ctaHref: '/privacy-policy',
        art: <PrivacyBarsArt />,
      },
      {
        id: 'priv-crypto',
        titleKey: 'landingExtra.pillars.privacy.cryptoTitle',
        descriptionKey: 'landingExtra.pillars.privacy.cryptoDesc',
        ctaLabelKey: 'landingExtra.pillars.privacy.cryptoCta',
        ctaHref: '/privacy-policy',
        art: <ShieldMosaicArt />,
      },
      {
        id: 'priv-export',
        titleKey: 'landingExtra.pillars.privacy.exportTitle',
        descriptionKey: 'landingExtra.pillars.privacy.exportDesc',
        ctaLabelKey: 'landingExtra.pillars.privacy.exportCta',
        ctaHref: '/privacy-policy',
        art: <VaultGridArt />,
      },
    ],
  },
];

function StickyScrollBand({
  band,
  bandIndex,
}: {
  band: PillarBand;
  bandIndex: number;
}) {
  const { t } = useI18n();
  const [activeIdx, setActiveIdx] = useState(0);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const BadgeIcon = band.badgeIcon;
  const isReversed = bandIndex % 2 === 1;

  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    itemRefs.current.forEach((node, idx) => {
      if (!node) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            setActiveIdx(idx);
          }
        },
        {
          rootMargin: '-38% 0px -38% 0px',
          threshold: 0.1,
        },
      );
      obs.observe(node);
      observers.push(obs);
    });

    return () => {
      observers.forEach((o) => o.disconnect());
    };
  }, []);

  const activeFeature = band.features[activeIdx] ?? band.features[0];

  return (
    <section
      id={band.id === 'privacy' ? 'privacy' : undefined}
      className={cn(
        'relative border-b border-border/60 bg-linear-to-b px-4 py-14 text-foreground transition-colors sm:px-6 sm:py-28 dark:text-white',
        band.bgClass,
      )}
    >
      <div
        aria-hidden="true"
        className="devtrack-dot-matrix pointer-events-none absolute inset-0 opacity-20 dark:opacity-22"
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-8 sm:space-y-12">
        {/* Band Header — alternates alignment to match zigzag layout */}
        <ScrollReveal
          className={cn(
            'space-y-3',
            isReversed && 'md:ml-auto md:flex md:max-w-2xl md:flex-col md:items-end md:text-right',
          )}
        >
          <span
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[10px] font-bold tracking-widest uppercase sm:px-4 sm:text-[11px]',
              band.badgeClass,
            )}
          >
            <BadgeIcon className="h-3.5 w-3.5" />
            {t(band.badgeTextKey)}
          </span>
          <h2
            className={cn(
              'font-mono text-2xl font-black tracking-tight sm:text-5xl',
              band.titleColor,
            )}
          >
            {t(band.titleKey)}
          </h2>
          <p
            className={cn(
              'max-w-2xl font-mono text-xs leading-relaxed sm:text-base',
              band.subtitleColor,
            )}
          >
            {t(band.subtitleKey)}
          </p>
        </ScrollReveal>

        {/* Native Smooth Sticky-Scroll Card with Alternating Left/Right Columns */}
        <div
          className={cn(
            'grid grid-cols-1 items-start gap-6 rounded-3xl border p-4 shadow-2xl sm:p-10 md:grid-cols-12 md:gap-10',
            band.cardBgClass,
          )}
        >
          {/* Text Column (Left on even bands, Right on odd bands) */}
          <div
            className={cn(
              'space-y-8 py-1 md:col-span-6 md:space-y-20 md:py-8',
              isReversed && 'md:order-last',
            )}
          >
            {band.features.map((feat, idx) => {
              const isActive = idx === activeIdx;
              return (
                <motion.div
                  key={feat.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveIdx(idx)}
                  animate={{
                    opacity: isActive ? 1 : 0.52,
                    y: isActive ? 0 : 4,
                  }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    'cursor-pointer space-y-2.5 border-l-2 pl-4 transition-colors sm:space-y-3 sm:pl-5',
                    isActive
                      ? band.activeBorderClass
                      : 'border-border/60 dark:border-white/15',
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold transition-colors',
                        isActive
                          ? band.activeStepClass
                          : 'border-border/70 bg-elevated/70 text-muted-foreground dark:border-white/15 dark:bg-white/5 dark:text-white/60',
                      )}
                    >
                      0{idx + 1}
                    </span>
                    <h3 className="font-mono text-base font-bold text-foreground sm:text-xl dark:text-white">
                      {t(feat.titleKey)}
                    </h3>
                  </div>
                  <p className="font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm dark:text-white/80">
                    {t(feat.descriptionKey)}
                  </p>
                  <div className="pt-1">
                    <Link href={feat.ctaHref} className="inline-block">
                      <LearnMoreHover className={band.ctaColor}>
                        {t(feat.ctaLabelKey)}
                      </LearnMoreHover>
                    </Link>
                  </div>
                  {/* Mobile inline artwork preview per feature */}
                  <div className="flex max-w-full justify-center overflow-hidden pt-2 md:hidden">
                    <div className="scale-90 sm:scale-100">{feat.art}</div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Sticky Geometric Mosaic Artwork (Right on even bands, Left on odd bands) */}
          <div
            className={cn(
              'hidden md:sticky md:top-32 md:col-span-6 md:flex md:flex-col md:items-center md:justify-center md:gap-5 md:py-8',
              isReversed && 'md:order-first',
            )}
          >
            <div className="relative flex w-full items-center justify-center">
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute h-48 w-64 rounded-full blur-3xl',
                  band.artGlowClass,
                )}
              />
              <Tilt3DCard maxTilt={5}>
                <div className="relative flex min-h-55 items-center justify-center">
                  <AnimatePresence mode="popLayout">
                    <motion.div
                      key={activeFeature.id}
                      initial={{ opacity: 0, scale: 0.92, y: 14 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.94, y: -14 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {activeFeature.art}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </Tilt3DCard>
            </div>

            {/* Interactive Step Indicator Pills */}
            <div className="flex items-center gap-2">
              {band.features.map((feat, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    data-no-btn-hover
                    aria-label={t('landingExtra.pillars.showFeatureAria', {
                      title: t(feat.titleKey),
                    })}
                    onClick={() => setActiveIdx(idx)}
                    className={cn(
                      'h-2 cursor-pointer rounded-full transition-all duration-300',
                      isActive
                        ? cn('w-7', band.dotActiveClass)
                        : 'w-2 bg-foreground/20 hover:bg-foreground/40 dark:bg-white/25 dark:hover:bg-white/50',
                    )}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function StickyPillarsShowcase() {
  return (
    <div id="features" className="w-full">
      {PILLAR_BANDS.map((band, idx) => (
        <StickyScrollBand key={band.id} band={band} bandIndex={idx} />
      ))}
    </div>
  );
}

/* ============================================================================
 * 2. CLICK-TO-REVEAL GLASSMORPHIC CROSSHAIR CARD (FRONT = ICON, BACK = DETAILS)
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
  const { t } = useI18n();
  const [flipped, setFlipped] = useState(false);
  const [pointer, setPointer] = useState({ x: 50, y: 50, active: false });

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setPointer({ x, y, active: true });
  };

  const handlePointerLeave = () => {
    setPointer((prev) => ({ ...prev, active: false }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -5 }}
      viewport={{ once: false, amount: 0.2 }}
      transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1300 }}
      className="group relative h-67.5 w-full sm:h-75"
    >
      {/* Ambient ember glow behind the frosted glass card on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-2xl bg-linear-to-br from-primary/25 via-amber-400/10 to-primary/20 opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100"
      />

      <motion.button
        type="button"
        data-no-btn-hover
        onClick={() => setFlipped((f) => !f)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-pressed={flipped}
        aria-label={
          flipped
            ? t('landingExtra.flipCards.hideDetailsAria', { title })
            : t('landingExtra.flipCards.revealDetailsAria', { title })
        }
        animate={{ rotateY: flipped ? 180 : 0 }}
        whileTap={{ scale: 0.985 }}
        transition={{ type: 'spring', stiffness: 200, damping: 22, mass: 0.9 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        {/* FRONT FACE — Icon Only + Glassmorphic Transformation on Hover */}
        <div
          style={{ backfaceVisibility: 'hidden' }}
          className="absolute inset-0 flex flex-col items-center justify-center border border-border/80 bg-card/80 p-8 transition-all duration-300 group-hover:border-primary/55 group-hover:bg-card/95 dark:bg-card/70 dark:group-hover:bg-card/40 group-hover:shadow-[0_22px_48px_-18px_rgba(204,65,11,0.28)] dark:group-hover:shadow-[0_24px_54px_-18px_rgba(255,113,51,0.36),inset_0_1px_0_rgba(255,255,255,0.22)] group-hover:backdrop-blur-2xl"
        >
          {/* Frosted glass inner sheen & cursor-tracking specular reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute inset-0 bg-linear-to-br from-white/14 via-white/3 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <div
              className="absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: pointer.active ? 1 : 0,
                background: `radial-gradient(240px circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.16), rgba(255,113,51,0.12) 42%, transparent 72%)`,
              }}
            />
          </div>

          <span aria-hidden="true" className="pointer-events-none absolute -top-2 -left-2 z-10 font-mono text-sm leading-none text-muted-foreground/70 transition-colors duration-300 group-hover:text-primary">
            +
          </span>
          <span aria-hidden="true" className="pointer-events-none absolute -top-2 -right-2 z-10 font-mono text-sm leading-none text-muted-foreground/70 transition-colors duration-300 group-hover:text-primary">
            +
          </span>
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-2 -left-2 z-10 font-mono text-sm leading-none text-muted-foreground/70 transition-colors duration-300 group-hover:text-primary">
            +
          </span>
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-2 -right-2 z-10 font-mono text-sm leading-none text-muted-foreground/70 transition-colors duration-300 group-hover:text-primary">
            +
          </span>

          <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl border border-border bg-elevated/85 text-foreground shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:border-primary/55 group-hover:bg-primary/15 group-hover:text-primary group-hover:shadow-[0_0_28px_-4px_rgba(255,113,51,0.55),inset_0_1px_0_rgba(255,255,255,0.22)] group-hover:backdrop-blur-md">
            <Icon className="h-10 w-10 transition-transform duration-300 group-hover:scale-105" />
          </div>
        </div>

        {/* BACK FACE — Revealed Strictly on Click with Frosted Glass Finish */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className="absolute inset-0 flex flex-col justify-between border border-primary/55 bg-linear-to-br from-card/85 via-card/75 to-primary/15 p-6 shadow-[0_24px_54px_-18px_rgba(255,113,51,0.34),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl transition-all duration-300 group-hover:border-primary/70 group-hover:from-card/65 group-hover:via-card/55 group-hover:to-primary/20"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute inset-0 bg-linear-to-br from-white/12 via-transparent to-primary/6" />
            <div
              className="absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: pointer.active ? 1 : 0,
                background: `radial-gradient(240px circle at ${100 - pointer.x}% ${pointer.y}%, rgba(255,255,255,0.14), rgba(255,113,51,0.10) 45%, transparent 72%)`,
              }}
            />
          </div>

          <span className="pointer-events-none absolute -top-2 -left-2 z-10 font-mono text-sm leading-none text-primary">
            +
          </span>
          <span className="pointer-events-none absolute -top-2 -right-2 z-10 font-mono text-sm leading-none text-primary">
            +
          </span>
          <span className="pointer-events-none absolute -bottom-2 -left-2 z-10 font-mono text-sm leading-none text-primary">
            +
          </span>
          <span className="pointer-events-none absolute -bottom-2 -right-2 z-10 font-mono text-sm leading-none text-primary">
            +
          </span>

          <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-primary/40 bg-primary/15 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            <Icon className="h-5 w-5" />
          </div>

          <div className="relative z-10 space-y-2">
            <h3 className="font-mono text-base font-bold tracking-tight text-foreground">
              {title}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-primary/35 bg-primary/12 px-2 py-0.5 font-mono text-[10px] font-medium text-primary backdrop-blur-sm"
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
  const { t } = useI18n();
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
  const contentY = useTransform(smoothProgress, [0, 1], [18, 0]);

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
          className="h-1 w-56 origin-center rounded-full bg-linear-to-r from-primary/20 via-primary to-primary/20 shadow-[0_0_26px_6px_rgba(204,65,11,0.7)] dark:h-0.75 dark:from-transparent dark:via-primary dark:to-transparent dark:shadow-[0_0_28px_6px_rgba(255,113,51,0.85)] sm:w-96"
        />
        <div className="relative flex justify-center">
          {/* Soft ambient bloom behind the clipped cone */}
          <motion.div
            style={{
              opacity: beamOpacity,
              scaleY: beamScaleY,
              transformOrigin: 'top center',
            }}
            className="absolute top-0 h-44 w-70 -translate-y-1 rounded-full bg-linear-to-b from-primary/45 via-primary/18 to-transparent blur-2xl dark:from-primary/30 dark:via-primary/10 sm:h-56 sm:w-140"
          />
          {/* Focused volumetric trapezoid beam */}
          <motion.div
            style={{
              opacity: beamOpacity,
              scaleY: beamScaleY,
              transformOrigin: 'top center',
            }}
            className="h-52 w-75 -translate-y-0.5 bg-linear-to-b from-primary/70 via-primary/28 to-transparent [clip-path:polygon(20%_0%,80%_0%,100%_100%,0%_100%)] blur-md dark:from-primary/45 dark:via-primary/14 dark:blur-xl sm:h-64 sm:w-160"
          />
        </div>
      </div>

      <motion.div
        style={{ y: contentY }}
        className="relative z-10 mx-auto max-w-2xl pt-16 sm:pt-20"
      >
        <div className="inline-flex items-center gap-2 font-mono text-xl font-semibold text-foreground sm:text-2xl">
          <Wrench className="h-5 w-5 text-primary" />
          <span>{t('landingExtra.finale.shipWith')}</span>
          <ShimmerText className="font-bold">DevTrack</ShimmerText>
        </div>
        <p className="mt-3 flex flex-wrap items-center justify-center gap-2 font-mono text-base text-muted-foreground sm:text-xl">
          <Zap className="h-4 w-4 text-primary" />
          <span>{finaleHeadline}</span>
        </p>

        <div className="mt-9">
          <Link
            href={isAuthenticated ? '/dashboard' : '/register'}
            className="dt-btn dt-btn-stroke group inline-flex h-12 items-center gap-2.5 rounded-2xl px-8 text-sm font-semibold backdrop-blur-md"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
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
  titleKey: string;
  captionKey: string;
}

const TUTORIAL_CONFIG: Record<
  ShowcaseTab,
  {
    labelKey: string;
    route: string;
    headlineKey: string;
    cardTitleKey: string;
    steps: TutorialStep[];
  }
> = {
  github: {
    labelKey: 'nav.groups.github',
    route: 'devtrack.app/repositories',
    headlineKey: 'landingExtra.demo.githubHeadline',
    cardTitleKey: 'landingExtra.demo.githubCardTitle',
    steps: [
      {
        titleKey: 'landingExtra.demo.githubStep1Title',
        captionKey: 'landingExtra.demo.githubStep1Caption',
      },
      {
        titleKey: 'landingExtra.demo.githubStep2Title',
        captionKey: 'landingExtra.demo.githubStep2Caption',
      },
      {
        titleKey: 'landingExtra.demo.githubStep3Title',
        captionKey: 'landingExtra.demo.githubStep3Caption',
      },
    ],
  },
  desktop: {
    labelKey: 'nav.mobile.focus',
    route: 'devtrack.app/focus-sessions',
    headlineKey: 'landingExtra.demo.desktopHeadline',
    cardTitleKey: 'landingExtra.demo.desktopCardTitle',
    steps: [
      {
        titleKey: 'landingExtra.demo.desktopStep1Title',
        captionKey: 'landingExtra.demo.desktopStep1Caption',
      },
      {
        titleKey: 'landingExtra.demo.desktopStep2Title',
        captionKey: 'landingExtra.demo.desktopStep2Caption',
      },
      {
        titleKey: 'landingExtra.demo.desktopStep3Title',
        captionKey: 'landingExtra.demo.desktopStep3Caption',
      },
    ],
  },
  wrapped: {
    labelKey: 'pages.monthlyWrapped.kicker',
    route: 'devtrack.app/wrapped/monthly',
    headlineKey: 'landingExtra.demo.wrappedHeadlineTab',
    cardTitleKey: 'landingExtra.demo.wrappedCardTitle',
    steps: [
      {
        titleKey: 'landingExtra.demo.wrappedStep1Title',
        captionKey: 'landingExtra.demo.wrappedStep1Caption',
      },
      {
        titleKey: 'landingExtra.demo.wrappedStep2Title',
        captionKey: 'landingExtra.demo.wrappedStep2Caption',
      },
      {
        titleKey: 'landingExtra.demo.wrappedStep3Title',
        captionKey: 'landingExtra.demo.wrappedStep3Caption',
      },
    ],
  },
};

const DEMO_REPOS = [
  { name: 'devtrack-monorepo', statusKey: 'landingExtra.demo.repoStatusSynced', isOrg: false },
  { name: 'obsidian-ember-ui', statusKey: 'landingExtra.demo.repoStatusPersonal', isOrg: false },
  { name: 'next-edge-starter', statusKey: 'landingExtra.demo.repoStatusCollaborator', isOrg: false },
  { name: 'corp-org/internal-portal', statusKey: 'landingExtra.demo.repoStatusOrg', isOrg: true },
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
  const { t } = useI18n();
  const demoRef = useRef<HTMLDivElement | null>(null);
  const hasEnteredViewRef = useRef(false);
  const [isInView, setIsInView] = useState(false);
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

  // Auto-pause demo whenever the user scrolls away from it
  useEffect(() => {
    const el = demoRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        setIsInView(visible);
        if (visible) {
          hasEnteredViewRef.current = true;
        } else if (hasEnteredViewRef.current) {
          setAutoPlay(false);
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setStepIndex(0);
  }, [activeTab]);

  // Live 1s ticking countdown only when visible & playing on Focus -> Step 2
  useEffect(() => {
    if (!isInView || !autoPlay || activeTab !== 'desktop' || stepIndex !== 1) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((s) => (s > 60 ? s - 1 : 25 * 60));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isInView, autoPlay, activeTab, stepIndex]);

  // Auto-advance guided tutorial every 4.2s only while in view & playing
  useEffect(() => {
    if (!isInView || !autoPlay || simulatingSync) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % 3);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isInView, autoPlay, simulatingSync, activeTab]);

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
    <div ref={demoRef} className="mx-auto max-w-4xl">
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
                <span className="relative z-10">{t(TUTORIAL_CONFIG[id].labelKey)}</span>
              </button>
            );
          })}
        </div>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="dt-btn dt-btn-outline inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card/85 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <IconSwap iconKey={autoPlay ? 'pause' : 'play'}>
              {autoPlay ? (
                <Pause className="h-3.5 w-3.5 text-primary" />
              ) : (
                <Play className="h-3.5 w-3.5 text-primary" />
              )}
            </IconSwap>
            <span>
              {autoPlay ? t('landingExtra.demo.autoDemo') : t('landingExtra.demo.paused')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSimulateSync}
            disabled={simulatingSync}
            className="dt-btn dt-btn-outline inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-card/85 px-3.5 py-2 text-xs font-medium text-foreground hover:text-primary disabled:opacity-60"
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
                ? t('common.syncing')
                : syncRuns > 0
                  ? t('landingExtra.demo.syncedCount', { count: syncRuns })
                  : t('landingExtra.demo.testSync')}
            </TextStateSwap>
          </button>
        </div>
      </div>

      {/* Framed 3D Tilt Interactive Tutorial Container */}
      <Tilt3DCard maxTilt={2}>
        <div className="overflow-hidden rounded-2xl border border-primary/35 bg-linear-to-b from-card via-card to-primary/25 p-3.5 shadow-2xl sm:rounded-3xl sm:p-8">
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
                  {t(currentConfig.headlineKey)}
                </h3>
                <span className="rounded-full border border-primary/40 bg-primary/15 px-3 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  {t('landingExtra.demo.stepCounter', { step: stepIndex + 1 })}
                </span>
              </div>

              {/* Guided 3-Step Tutorial Stepper */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {currentConfig.steps.map((step, idx) => {
                  const isCurrent = idx === stepIndex;
                  return (
                    <button
                      key={step.titleKey}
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
                        {t(step.titleKey)}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                        {t(step.captionKey)}
                      </p>
                      {isCurrent && autoPlay && isInView ? (
                        <motion.span
                          key={`bar-${activeTab}-${stepIndex}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 4.1, ease: 'linear' }}
                          className="absolute right-0 bottom-0 left-0 h-0.5 origin-left bg-primary"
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
                  <div className="min-w-0 max-w-41.25 truncate rounded-md border border-border/80 bg-background/80 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:max-w-none sm:px-3">
                    {currentConfig.route}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-semibold text-primary">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                    {t('landingExtra.demo.liveBadge')}
                  </span>
                </div>

                {/* Live Step-Animated Stage Body */}
                <div className="p-3.5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-foreground sm:text-sm">
                        {t(currentStep.titleKey)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {t(currentStep.captionKey)}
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
                    <div className="min-h-53.75 rounded-xl border border-border bg-card p-4 font-mono text-xs">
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
                            <div className="flex items-center justify-between gap-2.5 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2.5 sm:px-4 sm:py-3">
                              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
                                  <Github className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-foreground">
                                    {t('landingExtra.demo.ghHandshakeTitle')}
                                  </p>
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {t('landingExtra.demo.ghHandshakeScopes')}
                                  </p>
                                </div>
                              </div>
                              <SuccessCheck size={18} />
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <div className="rounded-lg border border-border/80 bg-elevated/60 p-3">
                                <p className="text-[10px] text-muted-foreground uppercase">
                                  {t('landingExtra.demo.encryptedCiphertext')}
                                </p>
                                <p className="mt-1 truncate text-[11px] text-primary">
                                  kid:v2:9f8a4c•••e71b
                                </p>
                              </div>
                              <div className="rounded-lg border border-border/80 bg-elevated/60 p-3">
                                <p className="text-[10px] text-muted-foreground uppercase">
                                  {t('landingExtra.demo.syncLockStatus')}
                                </p>
                                <p className="mt-1 text-[11px] text-emerald-400">
                                  {t('landingExtra.demo.syncLockReady')}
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
                                placeholder={t('landingExtra.demo.filterPlaceholder')}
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
                                    {t(repo.statusKey)}
                                  </span>
                                </motion.div>
                              ))}
                            </div>

                            <CraftCheckbox
                              checked={excludeOrgs}
                              onChange={setExcludeOrgs}
                              label={t('landingExtra.demo.excludeOrgsLabel')}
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
                                {t('landingExtra.demo.heatmapTitle')}
                              </span>
                              <span className="text-primary">
                                {t('landingExtra.demo.avgPrCycle')}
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
                                  {t('nav.items.commits')}
                                </p>
                              </div>
                              <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                                <p className="text-sm font-bold text-emerald-400">
                                  96%
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {t('landingExtra.demo.mergeRate')}
                                </p>
                              </div>
                              <div className="rounded-lg border border-border/70 bg-elevated/60 p-2">
                                <p className="text-sm font-bold text-primary">
                                  <NumberPopIn value={`${28 + syncRuns}d`} />
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {t('landingExtra.demo.streak')}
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
                                  {t('landingExtra.demo.electronCompanion')}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {t('landingExtra.demo.win32ActiveWindow')}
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
                                  {t('landingExtra.demo.dpapiBridgeSecret')}
                                </span>
                              </div>
                              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 text-center">
                                <ShieldCheck className="mx-auto h-6 w-6 text-emerald-400" />
                                <p className="mt-1.5 text-[11px] font-semibold text-foreground">
                                  {t('landingExtra.demo.chromeMv3')}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {t('landingExtra.demo.allowListedHosts')}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-border/70 bg-elevated/60 px-3 py-2 text-[11px]">
                              <span className="text-muted-foreground">
                                {t('landingExtra.demo.offlineQueueLabel')}
                              </span>
                              <span className="text-emerald-700 dark:text-emerald-400">
                                {t('landingExtra.demo.offlineQueueStatus')}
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
                            <div className="flex items-center gap-3 sm:gap-4">
                              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center sm:h-24 sm:w-24">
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
                                  {t('landingExtra.demo.deepWorkActive')}
                                </span>
                                <p className="text-sm font-bold text-foreground">
                                  {t('landingExtra.demo.floatingOverlayTitle')}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {t('landingExtra.demo.floatingOverlayDesc')}
                                </p>
                              </div>
                            </div>

                            <motion.div
                              animate={{ y: [0, -5, 0] }}
                              transition={{ duration: 2.4, repeat: Infinity }}
                              className="w-full rounded-xl border border-primary/50 bg-background/90 p-3 shadow-lg shadow-primary/15 sm:w-44"
                            >
                              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                                <span>{t('landingExtra.demo.pipWidget')}</span>
                                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                              </div>
                              <p className="mt-1 font-mono text-lg font-bold text-primary">
                                {formattedTimer}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {t('landingExtra.demo.pipTask')}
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
                            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                              <span className="min-w-0 truncate text-foreground">
                                VS Code — devtrack-monorepo
                              </span>
                              <span className="shrink-0 text-[10px] text-emerald-700 dark:text-emerald-400">
                                {t('landingExtra.demo.productivePlus')}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2">
                              <span className="flex min-w-0 items-center gap-2 text-foreground">
                                <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                                <span className="truncate">
                                  {localRedaction
                                    ? t('landingExtra.demo.droppedLocally')
                                    : t('landingExtra.demo.personalVault')}
                                </span>
                              </span>
                              <span className="shrink-0 text-[10px] text-amber-800 dark:text-amber-300">
                                {localRedaction
                                  ? t('landingExtra.demo.neverSynced')
                                  : t('landingExtra.demo.visible')}
                              </span>
                            </div>
                            <CraftCheckbox
                              checked={localRedaction}
                              onChange={setLocalRedaction}
                              label={t('landingExtra.demo.redactLocallyLabel')}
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
                              { labelKey: 'landingExtra.demo.focusScore', val: `${Math.min(100, 92 + syncRuns)} / 100`, pct: 92 },
                              { labelKey: 'landingExtra.demo.deepWorkTime', val: '68h 20m', pct: 84 },
                              { labelKey: 'landingExtra.demo.commitConsistency', val: t('landingExtra.demo.streakDaysVal'), pct: 78 },
                            ].map((row, idx) => (
                              <div key={row.labelKey} className="space-y-1">
                                <div className="flex justify-between text-[11px]">
                                  <span className="text-muted-foreground">
                                    {t(row.labelKey)}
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
                                    className="h-full rounded-full bg-linear-to-r from-primary to-amber-400"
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
                            className="flex flex-col items-center justify-between gap-4 rounded-xl border border-primary/40 bg-linear-to-br from-primary/20 via-card to-background p-4 sm:flex-row"
                          >
                            <div className="space-y-2">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                                <Flame className="h-3 w-3" />
                                {t('landingExtra.demo.decemberWrapped')}
                              </span>
                              <p className="text-base font-bold text-foreground">
                                {t('landingExtra.demo.wrappedHeadline')}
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
                              {t('landingExtra.demo.exportPng')}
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
                            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-border/80 bg-elevated/70 px-3 py-2.5">
                              <span className="flex min-w-0 items-center gap-2 text-foreground">
                                <Lock className="h-3.5 w-3.5 shrink-0 text-primary" />
                                <span className="truncate">
                                  {maskPrivateRepos
                                    ? t('landingExtra.demo.privateRepoMasked')
                                    : 'client-secret-api'}
                                </span>
                              </span>
                              <span className="shrink-0 text-[10px] text-emerald-700 dark:text-emerald-400">
                                {t('landingExtra.demo.expiringLink')}
                              </span>
                            </div>
                            <CraftCheckbox
                              checked={maskPrivateRepos}
                              onChange={setMaskPrivateRepos}
                              label={t('landingExtra.demo.maskPrivateReposLabel')}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </SkeletonReveal>

                  <div className="mt-5 flex items-center justify-between">
                    <Link
                      href={isAuthenticated ? '/dashboard' : '/login'}
                      className="dt-btn dt-btn-ember-ghost group inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
                    >
                      <span>{t('landingExtra.demo.tryItLive')}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                    <Link
                      href={isAuthenticated ? '/dashboard' : '/register'}
                      className="dt-btn dt-btn-primary group inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold"
                    >
                      <span>{isAuthenticated ? dashboardLabel : signUpLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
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
