'use client';

import { motion } from 'framer-motion';
import {
  Chrome,
  Code2,
  Cpu,
  Database,
  Globe,
  HardDrive,
  Layers,
  Monitor,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { useState } from 'react';
import { ScrollReveal } from '@/components/landing/landing-interactive-sections';
import { LandingNextPageBanner, LandingShell } from '@/components/landing/landing-shell';
import { MovingSquaresGrid } from '@/components/landing/moving-squares-grid';
import { TECH_STACK_ITEMS } from '@/components/landing/tech-icons';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

const CLIENT_SURFACES = [
  {
    icon: Globe,
    badge: 'WEB APP · VERCEL',
    title: 'Next.js 16 Dashboard',
    subtitle: 'React 19 · Tailwind CSS 4 · TanStack Query',
    description:
      'Fast Turbopack web workspace featuring 34 routes, Obsidian Ember light/dark/system themes, 5-locale i18n, Command Palette, Focus Overlays, Wrapped Story Decks, and strict JS performance budgets.',
    specs: ['Memory-only JWT + HttpOnly cookies', 'WCAG 2.1 AA audited in CI', 'CSP Report-Only + Nonce ready'],
  },
  {
    icon: Monitor,
    badge: 'DESKTOP · WINDOWS',
    title: 'Electron 45 Companion',
    subtitle: 'Win32 Foreground Tracker · DPAPI Vault',
    description:
      'Offline-first Windows desktop companion with local sensitive-app redaction, v1 schema disk-backed offline queue with poison quarantine, global Ctrl+Shift+P pause hotkey, and always-on-top Focus overlay.',
    specs: ['contextIsolation + sandbox enabled', 'X-Device-Token + idempotent batch sync', 'electron-updater release pipeline'],
  },
  {
    icon: Chrome,
    badge: 'EXTENSION · MV3',
    title: 'Chrome & Edge Extension',
    subtitle: 'Domain Allow-List · Loopback Bridge',
    description:
      'Minimal-permission Manifest V3 extension that tracks active tab duration strictly for domains you allow-list, ignores incognito windows, and talks only to the desktop loopback bridge.',
    specs: ['127.0.0.1:47891 loopback only', 'Paired extension ID auto-pinning', 'Zero page-content inspection'],
  },
  {
    icon: Code2,
    badge: 'IDE · OPT-IN',
    title: 'VS Code Extension',
    subtitle: 'Workspace · Language · Git Branch',
    description:
      'Lightweight opt-in VS Code companion authenticated via scoped write:ide personal access tokens in VS Code SecretStorage, buffering metadata heartbeats offline without ever reading source files.',
    specs: ['Workspace basename only (no full paths)', 'Scoped dt_pat_* token in OS keychain', 'FIFO offline buffer (500 cap)'],
  },
];

const BACKEND_PILLARS = [
  {
    icon: Server,
    title: 'NestJS 11 API (Node 24 LTS)',
    detail:
      'Modular REST API with Zod & DTO validation, OpenAPI 3.1 spec endpoint, structured JSON correlation logs, and fail-closed production metrics.',
  },
  {
    icon: Database,
    title: 'MongoDB Atlas + Mongoose 9',
    detail:
      'Compound-indexed collections, up/down schema migrations, distributed TTL SyncLocks with 5m lease heartbeats, and Mongo-backed durable job queue with DLQ.',
  },
  {
    icon: HardDrive,
    title: 'Shared Workspace Packages',
    detail:
      'Single-source TypeScript contracts across @devtrack/shared-types, DST-safe @devtrack/shared-utils, @devtrack/validation, and @devtrack/config.',
  },
  {
    icon: ShieldCheck,
    title: 'Hardened CI & Supply Chain',
    detail:
      'SHA-pinned GitHub Actions, Dependabot auto-promotion, CodeQL static analysis, blocking critical pnpm audit, 177+ automated tests, and Playwright + axe smoke checks.',
  },
];

export default function EcosystemPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [selectedTech, setSelectedTech] = useState<string | null>(null);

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
              <Cpu className="h-3.5 w-3.5" />
              UNIFIED TYPESCRIPT MONOREPO
            </span>
            <h1 className="font-mono text-3xl font-black tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Four Clients,{' '}
              <span className="text-primary">One Cohesive Engine</span>
            </h1>
            <p className="mx-auto max-w-2xl font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Built with pnpm workspaces on Node 24 LTS — sharing strict types, DST-safe time math,
              and Zod validation schemas across web, API, Windows desktop, browser, and VS Code.
            </p>
          </motion.div>
        </div>
      </section>

      {/* 4-Client Ecosystem Showcase */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <ScrollReveal className="mb-12 max-w-2xl space-y-2">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
            <Layers className="h-3.5 w-3.5" />
            CLIENT SURFACES
          </p>
          <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            Every Surface Works Offline-First
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {CLIENT_SURFACES.map((client, idx) => {
            const Icon = client.icon;
            return (
              <ScrollReveal
                key={client.title}
                delay={idx * 0.06}
                className="flex flex-col justify-between rounded-3xl border border-border/80 bg-card/90 p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-2xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/35 bg-primary/12 text-primary">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="rounded-full border border-border bg-elevated/70 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                      {client.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 font-mono text-lg font-bold text-foreground">
                    {client.title}
                  </h3>
                  <p className="mt-0.5 font-mono text-xs text-primary">{client.subtitle}</p>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {client.description}
                  </p>
                </div>

                <ul className="mt-5 space-y-1.5 border-t border-border/60 pt-4 font-mono text-[11px] text-foreground/90">
                  {client.specs.map((spec) => (
                    <li key={spec} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Backend & Infrastructure Architecture Banner */}
      <section className="border-y border-border/70 bg-card/35 px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <ScrollReveal className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
                <Terminal className="h-3.5 w-3.5" />
                BACKEND &amp; INFRASTRUCTURE
              </p>
              <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                Engineered for Reliability at $0 Core Overhead
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3.5 py-1.5 font-mono text-[11px] font-semibold text-foreground sm:self-auto">
              Vercel + Render + MongoDB Atlas
            </span>
          </ScrollReveal>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BACKEND_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <ScrollReveal
                  key={pillar.title}
                  delay={idx * 0.05}
                  className="rounded-2xl border border-border/80 bg-card/90 p-5 shadow-md transition-colors hover:border-primary/45"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/35 bg-primary/12 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-mono text-sm font-bold text-foreground">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {pillar.detail}
                  </p>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Monochrome-to-Color Tech Stack Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <ScrollReveal className="mb-10 text-center">
          <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
            TECHNOLOGY STACK
          </p>
          <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            Hover or Click Any Technology
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-muted-foreground sm:text-sm">
            Monochrome at rest, illuminating in full brand color on hover or selection.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {TECH_STACK_ITEMS.map((tech) => {
            const isSelected = selectedTech === tech.id;
            return (
              <button
                key={tech.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  setSelectedTech((prev) => (prev === tech.id ? null : tech.id))
                }
                className={cn(
                  'dt-btn dt-btn-outline group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border bg-card/85 px-4 py-5 font-mono text-xs font-semibold hover:bg-card hover:text-foreground sm:text-sm',
                  isSelected
                    ? '-translate-y-1 border-primary/70 bg-card text-foreground shadow-[0_12px_28px_-14px_rgba(255,113,51,0.5)]'
                    : 'border-border/80 text-muted-foreground',
                )}
              >
                <span
                  className={cn(
                    'transition-all duration-300 group-hover:scale-110 group-hover:opacity-100 group-hover:grayscale-0',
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
      </section>

      <LandingNextPageBanner
        eyebrow="READY TO START"
        title="See the Complete End-to-End Workflow"
        description="Jump back to the interactive workflow walkthrough or create your personal DevTrack workspace now."
        nextHref="/workflow"
        nextLabel="View Workflow"
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
