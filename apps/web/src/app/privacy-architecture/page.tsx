'use client';

import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/landing/landing-interactive-sections';
import { LandingNextPageBanner, LandingShell } from '@/components/landing/landing-shell';
import { MovingSquaresGrid } from '@/components/landing/moving-squares-grid';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/providers/i18n-provider';

const COLLECTED_SIGNALS = [
  'GitHub repository & contribution metadata (personal & collaborator repos only)',
  'Opt-in foreground app names & durations during scheduled working hours',
  'Opt-in allow-listed browser domain durations (incognito strictly ignored)',
  'Opt-in VS Code workspace basename, languageId, and Git branch duration',
  'Opt-in read-only .ics busy/meeting time blocks (titles stripped by default)',
  'User-authored projects, milestones, journal entries, goals & focus sessions',
];

const NEVER_COLLECTED_SIGNALS = [
  'Zero source code, file contents, or Git commit diffs',
  'Zero keystrokes, clipboard contents, or desktop screenshots',
  'Zero password managers, banking apps, or private/incognito tabs',
  'Zero chat/email window titles (Slack, Discord, Teams, Outlook stripped locally)',
  'Zero calendar attendee emails, descriptions, or meeting join URLs',
  'Zero unpreviewed data sent to any AI provider (SHA-256 preview hash required)',
];

const SECURITY_LAYERS = [
  {
    icon: KeyRound,
    badge: 'CRYPTOGRAPHY',
    title: 'AES-256-GCM Versioned Keyring',
    detail:
      'GitHub tokens, TOTP secrets, and encrypted .ics URLs are sealed using versioned kid-tagged AES-256-GCM envelopes with authenticated AAD and lazy zero-downtime key rotation.',
  },
  {
    icon: Fingerprint,
    badge: 'AUTHENTICATION',
    title: 'Passkeys, TOTP 2FA & Step-Up Re-Auth',
    detail:
      'Access tokens live in JS memory only (never localStorage), backed by rotating HttpOnly refresh cookies, CSRF double-submit protection, native WebAuthn Passkeys, and step-up headers for exports, API keys, and account deletion.',
  },
  {
    icon: Lock,
    badge: 'LOCAL BRIDGE',
    title: 'Loopback 127.0.0.1 + Extension ID Pinning',
    detail:
      'The Electron Companion binds strictly to 127.0.0.1:47891 with Host/Origin validation, paired extension ID pinning, DPAPI safeStorage encryption, and secret rotation.',
  },
  {
    icon: EyeOff,
    badge: 'DEFENSE IN DEPTH',
    title: 'Client + Server Privacy Sanitization',
    detail:
      'Redaction runs locally inside Electron before network sync and is re-enforced server-side on ingest (`enforceServerPrivacy`) with strict length caps and opt-in consent checks.',
  },
];

const SAMPLE_AI_PREVIEW_JSON = `{
  "schemaVersion": "1.0",
  "scope": "weekly_recap",
  "windowDays": 7,
  "github": {
    "commits": 24,
    "prsMerged": 5,
    "reviews": 7,
    "topRepositories": [
      { "name": "repo-1", "commits": 16 },
      { "name": "repo-2", "commits": 8 }
    ]
  },
  "productivity": {
    "trackedProductiveHours": 29.5,
    "avgFocusScore": 88,
    "activeDays": 5
  },
  "calendar": {
    "meetingHours": 4.5,
    "meetingCount": 6
  }
}`;

export default function PrivacyArchitecturePage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();

  return (
    <LandingShell>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-border/70 px-4 py-16 sm:px-6 sm:py-24">
        <MovingSquaresGrid squareSize={48} speed={0.22} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[120px]"
        />

        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
              <ShieldCheck className="h-3.5 w-3.5" />
              PRIVACY BY ARCHITECTURE · NOT PROMISES
            </span>
            <h1 className="font-mono text-3xl font-black tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Personal Analytics,{' '}
              <span className="text-primary">Never Surveillance</span>
            </h1>
            <p className="mx-auto max-w-2xl font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Every telemetry source is strictly opt-in, redacted locally before sync, exportable
              with one click, and permanently deletable across every collection.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/privacy-policy"
                className="dt-btn dt-btn-outline inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card/85 px-6 text-xs font-semibold text-foreground sm:text-sm"
              >
                <FileText className="h-4 w-4 text-primary" />
                <span>Read Privacy Policy</span>
              </Link>
              <Link
                href="/terms"
                className="dt-btn dt-btn-outline inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card/85 px-6 text-xs font-semibold text-foreground sm:text-sm"
              >
                <span>Terms of Service</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Side-by-Side Collected vs Never Collected */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <ScrollReveal className="mb-10 text-center">
          <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
            EXPLICIT DATA BOUNDARY
          </p>
          <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            What We Store vs. What Never Exists
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ScrollReveal className="rounded-3xl border border-[color:var(--success)]/35 bg-card/90 p-6 shadow-lg sm:p-7">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-[color:var(--success)]" />
              <h3 className="font-mono text-base font-bold text-foreground">
                Minimum Opt-In Signals Stored
              </h3>
            </div>
            <ul className="mt-5 space-y-3 text-xs leading-relaxed text-foreground/90 sm:text-sm">
              {COLLECTED_SIGNALS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--success)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>

          <ScrollReveal
            delay={0.08}
            className="rounded-3xl border border-primary/40 bg-card/90 p-6 shadow-lg sm:p-7"
          >
            <div className="flex items-center gap-2.5">
              <XCircle className="h-5 w-5 text-primary" />
              <h3 className="font-mono text-base font-bold text-foreground">
                Strictly Never Collected
              </h3>
            </div>
            <ul className="mt-5 space-y-3 text-xs leading-relaxed text-foreground/90 sm:text-sm">
              {NEVER_COLLECTED_SIGNALS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>
        </div>
      </section>

      {/* Cryptographic Defense-in-Depth Grid */}
      <section className="border-y border-border/70 bg-card/35 px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <ScrollReveal className="mb-12 max-w-2xl space-y-2">
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
              SECURITY ENGINEERING
            </p>
            <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              Four Hardened Layers of Protection
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {SECURITY_LAYERS.map((layer, idx) => {
              const Icon = layer.icon;
              return (
                <ScrollReveal
                  key={layer.title}
                  delay={idx * 0.06}
                  className="rounded-3xl border border-border/80 bg-card/90 p-6 shadow-md transition-colors hover:border-primary/45"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/35 bg-primary/12 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-primary uppercase">
                        {layer.badge}
                      </span>
                      <h3 className="font-mono text-base font-bold text-foreground">
                        {layer.title}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {layer.detail}
                  </p>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Verifiable AI Preview & Data Lifecycle Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <ScrollReveal className="space-y-4 lg:col-span-5">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
              <Eye className="h-3.5 w-3.5" />
              SHA-256 VERIFIED AI PREVIEW
            </p>
            <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              See Every Byte Before It Is Used
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Opt-in AI Summaries never access raw titles or source code. Before generation, the
              server constructs a sanitized aggregate JSON payload and locks it to a SHA-256 hash
              you review and confirm explicitly.
            </p>
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3 lg:grid-cols-1">
              <div className="flex items-start gap-2.5 rounded-2xl border border-border/80 bg-card/85 p-3.5">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="text-xs">
                  <p className="font-semibold text-foreground">Retention &amp; Dry-Run Compaction</p>
                  <p className="text-muted-foreground">
                    90/180/365-day or Forever retention with 7-day soft-delete grace.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-border/80 bg-card/85 p-3.5">
                <Download className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="text-xs">
                  <p className="font-semibold text-foreground">Full JSON &amp; Formula-Safe CSV Export</p>
                  <p className="text-muted-foreground">
                    Step-up verified exports covering every collection with truncation metadata.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-border/80 bg-card/85 p-3.5">
                <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="text-xs">
                  <p className="font-semibold text-foreground">Instant Cascade Account Deletion</p>
                  <p className="text-muted-foreground">
                    Permanently clears all user-scoped collections across MongoDB Atlas.
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.08} className="lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-primary/35 bg-card/95 shadow-2xl">
              <div className="flex items-center justify-between border-b border-border/70 bg-elevated/60 px-4 py-3 font-mono text-[11px]">
                <span className="font-semibold text-foreground">
                  sanitized-ai-payload.preview.json
                </span>
                <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                  SHA-256 Locked · Repos Masked
                </span>
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-foreground">
                {SAMPLE_AI_PREVIEW_JSON}
              </pre>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <LandingNextPageBanner
        eyebrow="NEXT PAGE · ECOSYSTEM"
        title="Inspect the 4-Client Architecture & Tech Stack"
        description="See how the Next.js 16 web app, NestJS 11 API, Electron 45 Windows Companion, Chrome MV3 extension, and VS Code extension connect."
        nextHref="/ecosystem"
        nextLabel="Browse Ecosystem"
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
