'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Cpu,
  Flame,
  GitBranch,
  Inbox,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  Terminal,
  Timer,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  InteractiveWorkflowDemo,
  ScrollReveal,
  ScrollStage,
} from '@/components/landing/landing-interactive-sections';
import { LandingNextPageBanner, LandingShell } from '@/components/landing/landing-shell';
import { MovingSquaresGrid } from '@/components/landing/moving-squares-grid';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';

const STAGES = [
  {
    id: 'capture',
    step: '01',
    labelKey: 'workflowPage.stages.capture.label',
    titleKey: 'workflowPage.stages.capture.title',
    summaryKey: 'workflowPage.stages.capture.summary',
    icon: Terminal,
  },
  {
    id: 'protect',
    step: '02',
    labelKey: 'workflowPage.stages.protect.label',
    titleKey: 'workflowPage.stages.protect.title',
    summaryKey: 'workflowPage.stages.protect.summary',
    icon: Lock,
  },
  {
    id: 'correlate',
    step: '03',
    labelKey: 'workflowPage.stages.correlate.label',
    titleKey: 'workflowPage.stages.correlate.title',
    summaryKey: 'workflowPage.stages.correlate.summary',
    icon: Cpu,
  },
  {
    id: 'reflect',
    step: '04',
    labelKey: 'workflowPage.stages.reflect.label',
    titleKey: 'workflowPage.stages.reflect.title',
    summaryKey: 'workflowPage.stages.reflect.summary',
    icon: Sparkles,
  },
] as const;

const DAY_BEATS = [
  {
    time: '09:00',
    titleKey: 'workflowPage.beats.triage.title',
    summaryKey: 'workflowPage.beats.triage.summary',
    icon: Inbox,
  },
  {
    time: '10:30',
    titleKey: 'workflowPage.beats.deepFocus.title',
    summaryKey: 'workflowPage.beats.deepFocus.summary',
    icon: Timer,
  },
  {
    time: '14:00',
    titleKey: 'workflowPage.beats.shipCi.title',
    summaryKey: 'workflowPage.beats.shipCi.summary',
    icon: Rocket,
  },
  {
    time: '17:30',
    titleKey: 'workflowPage.beats.wrapUp.title',
    summaryKey: 'workflowPage.beats.wrapUp.summary',
    icon: Flame,
  },
];

export default function WorkflowPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const [activeStage, setActiveStage] = useState<number>(0);

  return (
    <LandingShell>
      {/* Full-Viewport Split Asymmetric Hero with Live Signal Preview */}
      <ScrollStage variant="hero">
      <section className="relative flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center overflow-hidden border-b border-border/70 px-4 py-14 sm:min-h-[calc(100svh-4rem)] sm:px-6 sm:py-20">
        <MovingSquaresGrid squareSize={46} speed={0.26} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[320px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[120px] sm:h-[400px] sm:w-[760px] sm:blur-[150px]"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6 lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 font-mono text-[11px] font-semibold tracking-[0.2em] text-primary uppercase">
              {t('workflowPage.hero.badge')}
            </span>
            <h1 className="font-mono text-3xl font-black leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {t('workflowPage.hero.titleLead')}{' '}
              <span className="text-primary">{t('workflowPage.hero.titleAccent')}</span>
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t('workflowPage.hero.subtitle')}
            </p>
            <div className="flex w-full flex-col items-stretch gap-2.5 pt-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link
                href={isAuthenticated ? '/dashboard' : '/register'}
                className="dt-btn dt-btn-stroke group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-8 text-sm font-semibold backdrop-blur-md sm:w-auto"
              >
                <span>
                  {isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                href="/features"
                className="dt-btn dt-btn-surface group inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-7 text-sm font-semibold backdrop-blur-md sm:w-auto"
              >
                <span>{t('workflowPage.hero.exploreFeatures')}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </motion.div>

          {/* Right Hero Hook: Stylized Live Signal Flow Card */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0 lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card/90 p-4 shadow-2xl backdrop-blur-xl sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3 font-mono text-[11px]">
                <span className="flex items-center gap-2 font-semibold text-foreground">
                  <span className="h-2 w-2 rounded-full bg-primary" />
                  devtrack.pipeline
                </span>
                <span className="text-muted-foreground">{t('workflowPage.hero.pipelineMeta')}</span>
              </div>

              <div className="mt-4 space-y-2.5 font-mono text-xs">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-elevated/60 px-3 py-2.5 sm:px-3.5">
                  <span className="flex min-w-0 items-center gap-2 text-foreground sm:gap-2.5">
                    <GitBranch className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate">{t('workflowPage.hero.rowSources')}</span>
                  </span>
                  <span className="shrink-0 rounded-md bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {t('workflowPage.hero.badgeCaptured')}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-elevated/60 px-3 py-2.5 sm:px-3.5">
                  <span className="flex min-w-0 items-center gap-2 text-foreground sm:gap-2.5">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[color:var(--success)]" />
                    <span className="truncate">{t('workflowPage.hero.rowProtection')}</span>
                  </span>
                  <span className="shrink-0 rounded-md bg-[color:var(--success)]/15 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                    {t('workflowPage.hero.badgeProtected')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 sm:gap-2.5">
                  <div className="rounded-xl border border-primary/35 bg-primary/8 p-2.5 sm:p-3">
                    <p className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                      {t('workflowPage.hero.kpiFocusScore')}
                    </p>
                    <p className="mt-1 text-lg font-black text-primary sm:text-xl">92</p>
                  </div>
                  <div className="rounded-xl border border-border/80 bg-elevated/50 p-2.5 sm:p-3">
                    <p className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                      {t('workflowPage.hero.kpiDeepWork')}
                    </p>
                    <p className="mt-1 text-lg font-black text-foreground sm:text-xl">5.4h</p>
                  </div>
                  <div className="rounded-xl border border-border/80 bg-elevated/50 p-2.5 sm:p-3">
                    <p className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                      {t('workflowPage.hero.kpiCiPass')}
                    </p>
                    <p className="mt-1 text-lg font-black text-foreground sm:text-xl">99%</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
      </ScrollStage>

      {/* Interactive 4-Stage Explorer (Click Stage -> Live Visual Preview) */}
      <ScrollStage>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <ScrollReveal className="mb-10 max-w-xl space-y-2">
          <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
            {t('workflowPage.explorer.eyebrow')}
          </p>
          <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t('workflowPage.explorer.heading')}
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Clean Clickable Stage Selector */}
          <div className="space-y-2.5 lg:col-span-5">
            {STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const active = activeStage === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  data-no-btn-hover
                  onClick={() => setActiveStage(idx)}
                  className={cn(
                    'flex w-full cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200',
                    active
                      ? 'border-primary/55 bg-card shadow-lg'
                      : 'border-border/70 bg-card/45 hover:border-border hover:bg-card/80',
                  )}
                >
                  <div
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors',
                      active
                        ? 'border-primary/40 bg-primary/15 text-primary'
                        : 'border-border bg-elevated/70 text-muted-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.18em] text-primary uppercase">
                      <span>{stage.step}</span>
                      <span>·</span>
                      <span>{t(stage.labelKey)}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                      {t(stage.titleKey)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {t(stage.summaryKey)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Animated Stage Visual Showcase */}
          <div className="min-w-0 lg:col-span-7">
            <div className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-card to-primary/[0.08] p-4 shadow-2xl sm:min-h-[340px] sm:p-8">
              <div className="flex items-center justify-between border-b border-border/60 pb-3 font-mono text-[11px]">
                <span className="font-bold text-primary">
                  {t('workflowPage.explorer.stageCounter', {
                    step: STAGES[activeStage].step,
                  })}
                </span>
                <span className="text-muted-foreground">{t(STAGES[activeStage].labelKey)}</span>
              </div>

              <div className="my-6 flex-1">
                <AnimatePresence mode="wait">
                  {activeStage === 0 ? (
                    <motion.div
                      key="stage-0"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-3 font-mono text-xs"
                    >
                      {[
                        {
                          srcKey: 'workflowPage.explorer.s0Row1Src',
                          detailKey: 'workflowPage.explorer.s0Row1Detail',
                          tagKey: 'workflowPage.explorer.s0Row1Tag',
                        },
                        {
                          srcKey: 'workflowPage.explorer.s0Row2Src',
                          detailKey: 'workflowPage.explorer.s0Row2Detail',
                          tagKey: 'workflowPage.explorer.s0Row2Tag',
                        },
                        {
                          srcKey: 'workflowPage.explorer.s0Row3Src',
                          detailKey: 'workflowPage.explorer.s0Row3Detail',
                          tagKey: 'workflowPage.explorer.s0Row3Tag',
                        },
                      ].map((row) => (
                        <div
                          key={row.srcKey}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-background/70 px-4 py-3"
                        >
                          <div>
                            <p className="font-bold text-foreground">{t(row.srcKey)}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">{t(row.detailKey)}</p>
                          </div>
                          <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                            {t(row.tagKey)}
                          </span>
                        </div>
                      ))}
                    </motion.div>
                  ) : activeStage === 1 ? (
                    <motion.div
                      key="stage-1"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-3 font-mono text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-background/70 px-3.5 py-3 sm:px-4">
                        <span className="text-foreground">{t('workflowPage.explorer.s1Row1Label')}</span>
                        <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-bold text-primary">
                          {t('workflowPage.explorer.s1Row1Badge')}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-background/70 px-3.5 py-3 sm:px-4">
                        <span className="text-foreground">{t('workflowPage.explorer.s1Row2Label')}</span>
                        <span className="rounded-full border border-border bg-elevated px-2.5 py-0.5 text-[10px] text-muted-foreground">
                          {t('workflowPage.explorer.s1Row2Badge')}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-background/70 px-3.5 py-3 sm:px-4">
                        <span className="text-foreground">{t('workflowPage.explorer.s1Row3Label')}</span>
                        <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                          {t('workflowPage.explorer.s1Row3Badge')}
                        </span>
                      </div>
                    </motion.div>
                  ) : activeStage === 2 ? (
                    <motion.div
                      key="stage-2"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-4 font-mono text-xs"
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl border border-border/80 bg-background/70 p-4">
                          <p className="text-[10px] text-muted-foreground">
                            {t('workflowPage.explorer.s2FocusLabel')}
                          </p>
                          <p className="mt-1 text-2xl font-black text-primary">92 / 100</p>
                        </div>
                        <div className="rounded-2xl border border-border/80 bg-background/70 p-4">
                          <p className="text-[10px] text-muted-foreground">
                            {t('workflowPage.explorer.s2DeepWorkLabel')}
                          </p>
                          <p className="mt-1 text-2xl font-black text-foreground">3 × ≥90m</p>
                        </div>
                      </div>
                      <div className="space-y-2 rounded-2xl border border-border/80 bg-background/70 p-4">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-muted-foreground">
                            {t('workflowPage.explorer.s2MeetingsVsFocus')}
                          </span>
                          <span className="font-semibold text-foreground">1.5h / 6.2h</span>
                        </div>
                        <div className="flex h-2.5 overflow-hidden rounded-full bg-elevated">
                          <div className="w-[20%] bg-[color:var(--warning)]" />
                          <div className="w-[68%] bg-primary" />
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="stage-3"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-3 font-mono text-xs"
                    >
                      <div className="rounded-2xl border border-primary/35 bg-primary/10 p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-primary">
                            {t('workflowPage.explorer.s3RecapBadge')}
                          </span>
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                        </div>
                        <p className="mt-2 text-foreground">
                          {t('workflowPage.explorer.s3RecapStats')}
                        </p>
                      </div>
                      <div className="flex items-center justify-between rounded-2xl border border-border/80 bg-background/70 px-4 py-3">
                        <span className="text-foreground">{t('workflowPage.explorer.s3AiLabel')}</span>
                        <span className="text-[10px] font-semibold text-primary">
                          {t('workflowPage.explorer.s3AiBadge')}
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 font-mono text-[11px] text-muted-foreground">
                <span>{t('workflowPage.explorer.selectPrompt')}</span>
                <button
                  type="button"
                  onClick={() => setActiveStage((s) => (s + 1) % STAGES.length)}
                  className="cursor-pointer font-semibold text-primary hover:underline"
                >
                  {t('workflowPage.explorer.nextStep')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
      </ScrollStage>

      {/* Interactive Live Demo */}
      <ScrollStage>
      <section className="border-y border-border/70 bg-card/30 px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-5xl">
          <ScrollReveal className="mb-10 text-center">
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
              {t('workflowPage.sandbox.eyebrow')}
            </p>
            <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              {t('workflowPage.sandbox.heading')}
            </h2>
          </ScrollReveal>

          <ScrollReveal delay={0.05}>
            <InteractiveWorkflowDemo
              isAuthenticated={isAuthenticated}
              signUpLabel={t('landing.signUp')}
              dashboardLabel={t('landing.openDashboard')}
              onSyncComplete={() =>
                toast.success(
                  t('workflowPage.sandbox.toastTitle'),
                  t('workflowPage.sandbox.toastDesc'),
                  2400,
                )
              }
            />
          </ScrollReveal>
        </div>
      </section>
      </ScrollStage>

      {/* Clean 4-Beat Daily Cadence Strip */}
      <ScrollStage>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <ScrollReveal className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
              <CalendarClock className="h-3.5 w-3.5" />
              {t('workflowPage.cadence.eyebrow')}
            </p>
            <h2 className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('workflowPage.cadence.heading')}
            </h2>
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            {t('workflowPage.cadence.pausePrefix')}{' '}
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-[10px] text-foreground">
              Ctrl + Shift + P
            </kbd>
          </span>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DAY_BEATS.map((beat, idx) => {
            const Icon = beat.icon;
            return (
              <ScrollReveal
                key={beat.time}
                delay={idx * 0.05}
                className="rounded-2xl border border-border/80 bg-card/85 p-5 transition-colors hover:border-primary/45"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-primary">{beat.time}</span>
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <h3 className="mt-3 font-mono text-sm font-bold text-foreground">
                  {t(beat.titleKey)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {t(beat.summaryKey)}
                </p>
              </ScrollReveal>
            );
          })}
        </div>
      </section>
      </ScrollStage>

      <LandingNextPageBanner
        eyebrow={t('workflowPage.nextBanner.eyebrow')}
        title={t('workflowPage.nextBanner.title')}
        description={t('workflowPage.nextBanner.description')}
        nextHref="/features"
        nextLabel={t('workflowPage.hero.exploreFeatures')}
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
