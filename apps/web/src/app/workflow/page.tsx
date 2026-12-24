'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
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
import { ScrollReveal, InteractiveWorkflowDemo } from '@/components/landing/landing-interactive-sections';
import { LandingNextPageBanner, LandingShell } from '@/components/landing/landing-shell';
import { MovingSquaresGrid } from '@/components/landing/moving-squares-grid';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';

const PIPELINE_STAGES = [
  {
    step: '01',
    tag: 'CAPTURE',
    title: 'Zero-Friction Signal Collection',
    description:
      'Connect GitHub once for 24/7 incremental REST & GraphQL syncing across your personal and collaborator repos. Optionally pair the Electron 45 Windows Companion, Chrome/Edge MV3 extension, and VS Code extension.',
    highlights: [
      'Organization repo clutter filtered automatically',
      'Disk-backed offline queue with idempotent batch retries',
      'Workspace basename, languageId & branch only — never code',
    ],
    icon: Terminal,
  },
  {
    step: '02',
    tag: 'PROTECT',
    title: 'Local-First Redaction & Encryption',
    description:
      'Every privacy rule runs locally before data leaves your device. Sensitive apps, incognito windows, and private titles are stripped on-device, and server secrets are sealed inside an AES-256-GCM versioned keyring.',
    highlights: [
      'Password managers & banking titles dropped locally',
      'Loopback-only 127.0.0.1 bridge with extension ID pinning',
      'Re-enforced server-side privacy sanitizer on ingest',
    ],
    icon: Lock,
  },
  {
    step: '03',
    tag: 'CORRELATE',
    title: 'Deterministic Time & DORA Engine',
    description:
      'Overlapping desktop, browser, and manual segments resolve deterministically into DST-safe DailyProductivityRollup snapshots alongside Focus Score, PR cycle time, CI/DORA metrics, and Calendar deep-work windows.',
    highlights: [
      'Split, merge, reassign & undo without breaking totals',
      'Per-project classification overrides & rule packs',
      'Meeting load compared directly against ≥90m focus blocks',
    ],
    icon: Cpu,
  },
  {
    step: '04',
    tag: 'REFLECT',
    title: 'Actionable Digests, Wrapped & AI Recaps',
    description:
      'Turn raw momentum into daily standups, Attention Inbox priorities, Weekly Recaps, story-grade Monthly & Yearly Wrapped decks, and opt-in AI summaries locked to a SHA-256 preview of aggregate counts.',
    highlights: [
      'Attention Inbox surfaces failing CI, reviews & stale PRs',
      '1080×1920 PNG export & expiring masked share links',
      'Preview exact JSON payload before any AI synthesis',
    ],
    icon: Sparkles,
  },
];

const DAILY_TIMELINE = [
  {
    time: '09:00 AM',
    title: 'Morning Triage in Attention Inbox',
    detail:
      'Open DevTrack to see failing CI checks, pending PR reviews, and stale PRs sorted by severity alongside today’s Calendar meeting load.',
    icon: Inbox,
  },
  {
    time: '10:30 AM',
    title: 'Uninterrupted Deep-Work Block',
    detail:
      'Launch a 50-minute Focus Session with the floating PiP + desktop overlay. Electron Companion and VS Code silently log active language and focus momentum.',
    icon: Timer,
  },
  {
    time: '02:00 PM',
    title: 'Push, CI Webhooks & Calendar Balance',
    detail:
      'GitHub workflow_run and deployment_status webhooks update your CI pass rate, deploy frequency, and MTTR automatically while overlapping meetings merge cleanly.',
    icon: Rocket,
  },
  {
    time: '05:30 PM',
    title: '1-Click Standup & Engineering Journal',
    detail:
      'Copy an auto-generated standup digest summarizing today’s commits, merged PRs, and focus hours, or jot a quick technical note.',
    icon: GitBranch,
  },
  {
    time: 'FRIDAY',
    title: 'Weekly Recap & Opt-In AI Summary',
    detail:
      'Review week-over-week deltas in your local timezone, inspect the exact sanitized JSON payload, and export a clean Markdown summary.',
    icon: Flame,
  },
];

export default function WorkflowPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const toast = useToast();

  return (
    <LandingShell>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-border/70 px-4 py-16 sm:px-6 sm:py-24">
        <MovingSquaresGrid squareSize={48} speed={0.22} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[120px]"
        />

        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
              <Clock className="h-3.5 w-3.5" />
              END-TO-END DEVELOPER WORKFLOW
            </span>
            <h1 className="font-mono text-3xl font-black tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              From First Commit to{' '}
              <span className="text-primary">Weekly Mastery</span>
            </h1>
            <p className="mx-auto max-w-2xl font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
              See how DevTrack captures GitHub velocity, deep-work focus, CI health, and calendar
              rhythm without interrupting your flow — and without ever storing source code.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={isAuthenticated ? '/dashboard' : '/register'}
                className="dt-btn dt-btn-primary group inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-hover px-7 text-sm font-semibold text-primary-foreground"
              >
                <span>
                  {isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                href="/features"
                className="dt-btn dt-btn-outline inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card/85 px-6 text-sm font-medium text-foreground"
              >
                <span>Browse All Features</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Interactive Live Walkthrough Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <ScrollReveal className="mb-10 text-center">
          <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
            INTERACTIVE WALKTHROUGH
          </p>
          <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            Try the Live Workflow Preview
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-muted-foreground sm:text-sm">
            Switch between GitHub Sync, Focus Companion, and Wrapped modes to inspect each step
            hands-on.
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.06}>
          <InteractiveWorkflowDemo
            isAuthenticated={isAuthenticated}
            signUpLabel={t('landing.signUp')}
            dashboardLabel={t('landing.openDashboard')}
            onSyncComplete={() =>
              toast.success(
                'Workflow preview synced',
                'Commits, PR velocity, and Focus Score updated.',
                2400,
              )
            }
          />
        </ScrollReveal>
      </section>

      {/* 4-Stage Pipeline Deep Dive */}
      <section className="border-y border-border/70 bg-card/35 px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <ScrollReveal className="mb-12 max-w-2xl space-y-2">
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
              4-STAGE DATA PIPELINE
            </p>
            <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              Deterministic, Offline-First &amp; Verifiable
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Every signal follows an explicit, auditable path from capture to insight — with zero
              black boxes and full rollback/undo support.
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {PIPELINE_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <ScrollReveal
                  key={stage.step}
                  delay={idx * 0.06}
                  className="group relative overflow-hidden rounded-3xl border border-border/80 bg-card/90 p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-primary/45 hover:shadow-2xl"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/35 bg-primary/12 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-primary uppercase">
                          STEP {stage.step} · {stage.tag}
                        </span>
                        <h3 className="font-mono text-base font-bold text-foreground sm:text-lg">
                          {stage.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {stage.description}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-border/70 pt-4">
                    {stage.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 font-mono text-[11px] text-foreground/90"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* A Day in the Life Scrollable Timeline */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
        <ScrollReveal className="mb-12 text-center">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
            <CalendarClock className="h-3.5 w-3.5" />
            REAL-WORLD CADENCE
          </p>
          <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            How DevTrack Fits Your Engineering Day
          </h2>
        </ScrollReveal>

        <div className="relative space-y-4 before:absolute before:top-4 before:bottom-4 before:left-5 before:w-px before:bg-border sm:before:left-24">
          {DAILY_TIMELINE.map((slot, idx) => {
            const Icon = slot.icon;
            return (
              <ScrollReveal
                key={slot.time}
                delay={idx * 0.05}
                className="relative flex flex-col gap-3 pl-12 sm:flex-row sm:items-start sm:gap-8 sm:pl-0"
              >
                <div className="shrink-0 font-mono text-xs font-bold text-primary sm:w-20 sm:pt-4 sm:text-right">
                  {slot.time}
                </div>
                <div className="absolute top-4 left-3.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-primary bg-background sm:left-[89px]" />
                <div className="flex-1 rounded-2xl border border-border/80 bg-card/85 p-5 shadow-md transition-colors hover:border-primary/40">
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-primary" />
                    <h3 className="font-mono text-sm font-bold text-foreground sm:text-base">
                      {slot.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {slot.detail}
                  </p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Highlight Banner */}
        <ScrollReveal delay={0.1} className="mt-14">
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/30 bg-primary/8 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="font-mono text-xs font-bold text-foreground sm:text-sm">
                  Pause everything globally in one shortcut
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Press <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-foreground">Ctrl + Shift + P</kbd> anytime in the Windows Companion to pause desktop tracking immediately.
                </p>
              </div>
            </div>
            <Link
              href="/privacy-architecture"
              className="dt-btn dt-btn-outline shrink-0 rounded-full border border-border bg-card px-4 py-2 font-mono text-xs font-semibold text-foreground"
            >
              Inspect Privacy →
            </Link>
          </div>
        </ScrollReveal>
      </section>

      <LandingNextPageBanner
        eyebrow="NEXT PAGE · FEATURES"
        title="Explore Every DevTrack Capability"
        description="Filter across GitHub & CI, Focus & Time, Developer Journey, Wrapped & AI Summaries, and offline Dev Tools."
        nextHref="/features"
        nextLabel="Explore Features"
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
