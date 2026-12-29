'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Boxes,
  Code2,
  Cpu,
  Database,
  Globe,
  Layers,
  Monitor,
  Server,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ScrollReveal, ScrollStage } from '@/components/landing/landing-interactive-sections';
import { LandingNextPageBanner, LandingShell } from '@/components/landing/landing-shell';
import { MovingSquaresGrid } from '@/components/landing/moving-squares-grid';
import { TECH_STACK_ITEMS } from '@/components/landing/tech-icons';
import { ChromeIcon as Chrome } from '@/components/shared/brand-icons';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

const CLIENTS = [
  {
    id: 'web',
    tab: 'Web Dashboard',
    workspacePath: 'apps/web',
    protocol: 'HTTPS · Memory JWT',
    badge: 'NEXT.JS 16 · VERCEL',
    title: 'Fast, Accessible Command Center',
    summary:
      '38 routes, Obsidian Ember light/dark/system themes, 5 languages, Command Palette, and strict JS budgets.',
    specs: [
      'Memory-only JWT + rotating HttpOnly cookies',
      'WCAG 2.1 AA audited with Playwright + axe',
      'Shared First-Load JS locked under 185 KB',
    ],
    icon: Globe,
  },
  {
    id: 'desktop',
    tab: 'Windows Companion',
    workspacePath: 'apps/desktop',
    protocol: 'Win32 · DPAPI',
    badge: 'ELECTRON 45 · WIN32',
    title: 'Offline-First Focus Companion',
    summary:
      'Lightweight Win32 foreground tracker with local redaction, disk-backed queue, and floating Focus overlay.',
    specs: [
      'DPAPI safeStorage + contextIsolation sandbox',
      'v1 offline queue + poison-message quarantine',
      'Global Ctrl+Shift+P instant privacy pause',
    ],
    icon: Monitor,
  },
  {
    id: 'browser',
    tab: 'Chrome / Edge MV3',
    workspacePath: 'apps/browser-extension',
    protocol: '127.0.0.1:47891 · MV3',
    badge: 'MANIFEST V3 · ALLOW-LIST',
    title: 'Zero-Noise Domain Tracking',
    summary:
      'Measures active tab time strictly for domains you allow-list and skips incognito windows completely.',
    specs: [
      'Loopback-only 127.0.0.1:47891 local bridge',
      'Auto-pinned extension ID + rotatable secret',
      'Zero page content or history permissions',
    ],
    icon: Chrome,
  },
  {
    id: 'vscode',
    tab: 'VS Code Extension',
    workspacePath: 'apps/vscode-extension',
    protocol: 'VS Code API · Keychain',
    badge: 'STRICTLY OPT-IN IDE',
    title: 'Workspace, Language & Branch Signal',
    summary:
      'Captures coding rhythm per workspace basename, languageId, and Git branch without ever reading files.',
    specs: [
      'Scoped dt_pat_* (write:ide) stored in OS keychain',
      'Strips full local paths to folder basename only',
      'Offline FIFO heartbeat buffer (500 cap)',
    ],
    icon: Code2,
  },
] as const;

const SHARED_PACKAGES = [
  {
    name: '@devtrack/shared-types',
    tag: 'Contracts',
    summary: 'End-to-end TypeScript DTOs, telemetry schemas, and API response contracts.',
    icon: Boxes,
  },
  {
    name: '@devtrack/shared-utils',
    tag: 'Time Math',
    summary: 'DST-safe calendar rollups, Focus Score calculators, and local redaction helpers.',
    icon: Cpu,
  },
  {
    name: '@devtrack/validation',
    tag: 'Zod v4',
    summary: 'Shared runtime validation pipes guarding every API boundary and local payload.',
    icon: ShieldCheck,
  },
  {
    name: '@devtrack/config',
    tag: 'Tooling',
    summary: 'Unified TypeScript compiler presets across NestJS, Next.js, Electron, and extensions.',
    icon: Wrench,
  },
] as const;

const TECH_ROLES: Record<string, string> = {
  typescript: 'Strict end-to-end types shared across all 4 clients, workspace packages, and the NestJS API.',
  nextjs: 'App Router web dashboard with 38 routes, i18n, and strict First-Load JS budgets.',
  react: 'Concurrent UI primitives powering interactive analytics, simulators, and Wrapped stories.',
  nestjs: 'Modular REST API with OpenAPI 3.1, Zod pipes, durable job queues, and correlation logs.',
  mongodb: 'MongoDB Atlas + Mongoose 9 with compound indexes, TTL SyncLocks, and tested migrations.',
  electron: 'Sandboxed Windows Companion with Win32 foreground sensing, DPAPI storage, and offline queue.',
  tailwind: 'Design-token driven Obsidian Ember styling across light, dark, and system themes.',
  github: 'GraphQL & REST ingestion for commits, PR reviews, DORA metrics, and collaborator repos.',
  python: 'First-class language classification and coding rhythm attribution in IDE telemetry.',
  go: 'Tracked across GitHub repositories, VS Code language signals, and language breakdown charts.',
  rust: 'Supported in workspace language detection, project stack tags, and Wrapped highlights.',
  vue: 'Recognized across repository stack summaries and IDE language telemetry streams.',
  nodejs: 'Node 24 LTS runtime powering the NestJS API, build pipelines, and monorepo tooling.',
  docker: 'Containerized local development, reproducible CI environments, and deployment parity.',
};

const INFRA_CARDS = [
  {
    icon: Server,
    badge: 'API RUNTIME',
    title: 'NestJS 11 · Node 24 LTS',
    summary: 'OpenAPI 3.1, Zod pipes, durable MongoDB job queue & correlation logs.',
  },
  {
    icon: Database,
    badge: 'DATA LAYER',
    title: 'MongoDB Atlas · Mongoose 9',
    summary: 'Compound indexes, TTL SyncLocks, up/down migrations & tested drills.',
  },
  {
    icon: ShieldCheck,
    badge: 'SUPPLY CHAIN',
    title: 'Hardened Supply Chain CI',
    summary: 'SHA-pinned Actions, CodeQL, critical audit gate & 177+ automated tests.',
  },
] as const;

export default function EcosystemPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [activeClient, setActiveClient] = useState<number>(0);
  const [selectedTech, setSelectedTech] = useState<string | null>(null);

  const client = CLIENTS[activeClient];
  const selectedTechItem = selectedTech
    ? TECH_STACK_ITEMS.find((item) => item.id === selectedTech) ?? null
    : null;

  return (
    <LandingShell>
      {/* Full-Viewport Editorial Hero + Architecture Topology */}
      <ScrollStage variant="hero">
      <section className="relative flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center overflow-hidden border-b border-border/70 px-4 py-14 text-center sm:min-h-[calc(100svh-4rem)] sm:px-6 sm:py-20">
        <MovingSquaresGrid squareSize={46} speed={0.26} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[320px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[120px] sm:h-[400px] sm:w-[760px] sm:blur-[150px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto max-w-5xl space-y-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 font-mono text-[11px] font-semibold tracking-[0.2em] text-primary uppercase">
            ECOSYSTEM
          </span>
          <h1 className="font-mono text-3xl font-black leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            Four native surfaces.{' '}
            <span className="text-primary">One TypeScript monorepo.</span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
            Shared types, DST-safe time math, and Zod validation across web, API, Windows desktop,
            browser, and VS Code.
          </p>

          {/* Compact Visual Topology Bar */}
          <div className="mx-auto mt-6 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card/85 px-3.5 py-2.5 font-mono text-[11px] text-foreground shadow-lg backdrop-blur-md sm:gap-2.5 sm:px-5 sm:py-3 sm:text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 sm:px-3 sm:py-1.5">
              <Layers className="h-3.5 w-3.5 text-primary" />
              4 Clients
            </span>
            <span className="text-primary">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 sm:px-3 sm:py-1.5">
              <Boxes className="h-3.5 w-3.5 text-primary" />
              4 Packages
            </span>
            <span className="text-primary">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/12 px-2.5 py-1 font-semibold text-primary sm:px-3 sm:py-1.5">
              <Server className="h-3.5 w-3.5" />
              NestJS 11 API
            </span>
            <span className="text-primary">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 sm:px-3 sm:py-1.5">
              <Database className="h-3.5 w-3.5 text-primary" />
              MongoDB Atlas
            </span>
          </div>

          <div className="mx-auto flex w-full max-w-xs flex-col items-stretch justify-center gap-2.5 pt-2 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <Link
              href={isAuthenticated ? '/dashboard' : '/register'}
              className="dt-btn dt-btn-stroke group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-8 text-sm font-semibold backdrop-blur-md sm:w-auto"
            >
              <span>
                {isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <a
              href="#clients"
              className="dt-btn dt-btn-surface group inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-7 text-sm font-semibold backdrop-blur-md sm:w-auto"
            >
              <span>Explore Clients</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </a>
          </div>
        </motion.div>
      </section>
      </ScrollStage>

      {/* Interactive 4-Client Window Explorer */}
      <ScrollStage>
      <section id="clients" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-20">
        <ScrollReveal className="mb-8 text-center">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
            <Layers className="h-3.5 w-3.5" />
            NATIVE SURFACES
          </p>
          <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            Purpose-Built for Every Workflow
          </h2>
        </ScrollReveal>

        <div className="mb-8 flex justify-center">
          <div className="grid w-full max-w-xl grid-cols-2 gap-1 rounded-2xl border border-border/80 bg-card/90 p-1.5 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center">
            {CLIENTS.map((item, idx) => {
              const Icon = item.icon;
              const active = activeClient === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-no-btn-hover
                  onClick={() => setActiveClient(idx)}
                  className={cn(
                    'relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 font-mono text-[11px] font-semibold transition-colors sm:gap-2 sm:px-4 sm:text-xs',
                    active
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="ecosystem-client-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/30"
                    />
                  ) : null}
                  <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                  <span className="relative z-10 truncate">{item.tab}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-card to-primary/[0.08] p-4 shadow-2xl sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={client.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
            >
              {/* Left Specs */}
              <div className="space-y-4 lg:col-span-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full border border-primary/35 bg-primary/10 px-3 py-0.5 font-mono text-[10px] font-bold tracking-[0.18em] text-primary uppercase">
                    {client.badge}
                  </span>
                  <span className="inline-flex rounded-full border border-border/80 bg-elevated/70 px-2.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                    {client.workspacePath}
                  </span>
                </div>
                <h3 className="font-mono text-2xl font-bold text-foreground sm:text-3xl">
                  {client.title}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {client.summary}
                </p>
                <ul className="space-y-2 border-t border-border/70 pt-4 font-mono text-xs text-foreground/90">
                  {client.specs.map((spec) => (
                    <li key={spec} className="flex items-center gap-2.5">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right Stylized Client Window Preview */}
              <div className="min-w-0 lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-background/85 shadow-xl">
                  <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-elevated/60 px-3.5 py-2.5 font-mono text-[11px] sm:px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--danger)]/75" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--warning)]/75" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--success)]/75" />
                    </div>
                    <span className="truncate text-muted-foreground">{client.tab}</span>
                    <span className="hidden rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary sm:inline-flex">
                      {client.protocol}
                    </span>
                  </div>

                  <div className="p-3.5 font-mono text-xs sm:p-5">
                    {client.id === 'web' ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                          <div className="rounded-xl border border-border bg-card p-2.5 sm:p-3">
                            <p className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                              FOCUS
                            </p>
                            <p className="mt-1 text-base font-black text-primary sm:text-lg">92</p>
                          </div>
                          <div className="rounded-xl border border-border bg-card p-2.5 sm:p-3">
                            <p className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                              COMMITS
                            </p>
                            <p className="mt-1 text-base font-black text-foreground sm:text-lg">
                              412
                            </p>
                          </div>
                          <div className="rounded-xl border border-border bg-card p-2.5 sm:p-3">
                            <p className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                              ROUTES
                            </p>
                            <p className="mt-1 text-base font-black text-foreground sm:text-lg">
                              38
                            </p>
                          </div>
                        </div>
                        <div className="rounded-xl border border-primary/30 bg-primary/8 px-3 py-2.5 text-[11px] text-foreground sm:px-3.5 sm:text-xs">
                          Obsidian Ember · EN / FIL / 中文 / 日本語 / 한국어
                        </div>
                      </div>
                    ) : client.id === 'desktop' ? (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">Bridge 127.0.0.1:47891</span>
                          <span className="inline-flex items-center gap-1.5 font-bold text-primary">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            ONLINE
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">Offline Queue (v1)</span>
                          <span className="text-muted-foreground">0 pending · 0 quarantined</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">Focus Overlay Timer</span>
                          <span className="font-bold text-primary">24:18</span>
                        </div>
                      </div>
                    ) : client.id === 'browser' ? (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">github.com</span>
                          <span className="font-bold text-primary">Allowed</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">docs.nestjs.com</span>
                          <span className="font-bold text-primary">Allowed</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-muted-foreground">Incognito Windows</span>
                          <span className="text-muted-foreground">Blocked</span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="rounded-xl border border-border bg-card p-3 sm:p-3.5">
                          <p className="text-[10px] text-primary">IDE HEARTBEAT (OPT-IN)</p>
                          <p className="mt-1.5 text-foreground">workspace: &quot;devtrack&quot;</p>
                          <p className="text-muted-foreground">
                            languageId: &quot;typescript&quot;
                          </p>
                          <p className="text-muted-foreground">branch: &quot;main&quot;</p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-primary/30 bg-primary/8 px-3 py-2 sm:px-3.5">
                          <span className="text-foreground">Status Bar</span>
                          <span className="font-semibold text-primary">DevTrack · Active</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Shared Workspace Packages Strip */}
        <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {SHARED_PACKAGES.map((pkg, idx) => {
            const Icon = pkg.icon;
            return (
              <ScrollReveal
                key={pkg.name}
                delay={idx * 0.04}
                className="rounded-2xl border border-border/80 bg-card/85 p-4 transition-colors hover:border-primary/45"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="h-4 w-4 text-primary" />
                  <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    {pkg.tag}
                  </span>
                </div>
                <p className="mt-3 truncate font-mono text-xs font-bold text-foreground">
                  {pkg.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {pkg.summary}
                </p>
              </ScrollReveal>
            );
          })}
        </div>
      </section>
      </ScrollStage>

      {/* Monochrome-to-Color Interactive Tech Stack Wall */}
      <ScrollStage>
      <section className="border-y border-border/70 bg-card/30 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <ScrollReveal className="mb-10 text-center">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              TECH STACK
            </p>
            <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              Hover or Click to Illuminate
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs text-muted-foreground sm:text-sm">
              Select any technology to inspect how it fits into DevTrack&apos;s monorepo and
              telemetry pipeline.
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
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
                    'dt-btn dt-btn-outline group flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border bg-card/85 px-3 py-4 font-mono text-[11px] font-semibold hover:bg-card hover:text-foreground sm:gap-3 sm:px-3.5 sm:py-5 sm:text-xs',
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
                  <span className="text-center leading-tight">{tech.name}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {selectedTechItem ? (
              <motion.div
                key={selectedTechItem.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="mx-auto mt-6 flex max-w-2xl flex-col items-center justify-between gap-2 rounded-2xl border border-primary/35 bg-card/95 px-5 py-3.5 text-center shadow-lg sm:flex-row sm:text-left"
              >
                <div className="space-y-0.5">
                  <p className="font-mono text-xs font-bold text-primary">
                    {selectedTechItem.name}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {TECH_ROLES[selectedTechItem.id]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTech(null)}
                  className="shrink-0 cursor-pointer rounded-lg border border-border/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  Clear
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </section>
      </ScrollStage>

      {/* Compact 3-Column Infrastructure Strip */}
      <ScrollStage>
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <ScrollReveal className="mb-8 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
              BACKEND &amp; DELIVERY
            </p>
            <h2 className="mt-1.5 font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Production-Hardened Foundation
            </h2>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            pnpm workspaces · TypeScript 5.8 · Automated CI
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {INFRA_CARDS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal
                key={item.title}
                delay={idx * 0.05}
                className="rounded-2xl border border-border/80 bg-card/85 p-5 transition-colors hover:border-primary/45"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="rounded-full border border-border/80 bg-elevated/70 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {item.badge}
                  </span>
                </div>
                <h3 className="mt-3 font-mono text-sm font-bold text-foreground">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {item.summary}
                </p>
              </ScrollReveal>
            );
          })}
        </div>
      </section>
      </ScrollStage>

      <LandingNextPageBanner
        eyebrow="START BUILDING"
        title="Launch Your DevTrack Workspace"
        description="Return to the landing overview or sign up to connect GitHub in under a minute."
        nextHref="/"
        nextLabel="Back to Home"
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
