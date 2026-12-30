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
    tabKey: 'ecosystemPage.clients.web.tab',
    workspacePath: 'apps/web',
    protocol: 'HTTPS · Memory JWT',
    badgeKey: 'ecosystemPage.clients.web.badge',
    titleKey: 'ecosystemPage.clients.web.title',
    summaryKey: 'ecosystemPage.clients.web.summary',
    specKeys: [
      'ecosystemPage.clients.web.spec1',
      'ecosystemPage.clients.web.spec2',
      'ecosystemPage.clients.web.spec3',
    ],
    icon: Globe,
  },
  {
    id: 'desktop',
    tabKey: 'ecosystemPage.clients.desktop.tab',
    workspacePath: 'apps/desktop',
    protocol: 'Win32 · DPAPI',
    badgeKey: 'ecosystemPage.clients.desktop.badge',
    titleKey: 'ecosystemPage.clients.desktop.title',
    summaryKey: 'ecosystemPage.clients.desktop.summary',
    specKeys: [
      'ecosystemPage.clients.desktop.spec1',
      'ecosystemPage.clients.desktop.spec2',
      'ecosystemPage.clients.desktop.spec3',
    ],
    icon: Monitor,
  },
  {
    id: 'browser',
    tabKey: 'ecosystemPage.clients.browser.tab',
    workspacePath: 'apps/browser-extension',
    protocol: '127.0.0.1:47891 · MV3',
    badgeKey: 'ecosystemPage.clients.browser.badge',
    titleKey: 'ecosystemPage.clients.browser.title',
    summaryKey: 'ecosystemPage.clients.browser.summary',
    specKeys: [
      'ecosystemPage.clients.browser.spec1',
      'ecosystemPage.clients.browser.spec2',
      'ecosystemPage.clients.browser.spec3',
    ],
    icon: Chrome,
  },
  {
    id: 'vscode',
    tabKey: 'ecosystemPage.clients.vscode.tab',
    workspacePath: 'apps/vscode-extension',
    protocol: 'VS Code API · Keychain',
    badgeKey: 'ecosystemPage.clients.vscode.badge',
    titleKey: 'ecosystemPage.clients.vscode.title',
    summaryKey: 'ecosystemPage.clients.vscode.summary',
    specKeys: [
      'ecosystemPage.clients.vscode.spec1',
      'ecosystemPage.clients.vscode.spec2',
      'ecosystemPage.clients.vscode.spec3',
    ],
    icon: Code2,
  },
] as const;

const SHARED_PACKAGES = [
  {
    name: '@devtrack/shared-types',
    tagKey: 'ecosystemPage.packages.sharedTypesTag',
    summaryKey: 'ecosystemPage.packages.sharedTypesSummary',
    icon: Boxes,
  },
  {
    name: '@devtrack/shared-utils',
    tagKey: 'ecosystemPage.packages.sharedUtilsTag',
    summaryKey: 'ecosystemPage.packages.sharedUtilsSummary',
    icon: Cpu,
  },
  {
    name: '@devtrack/validation',
    tagKey: 'ecosystemPage.packages.validationTag',
    summaryKey: 'ecosystemPage.packages.validationSummary',
    icon: ShieldCheck,
  },
  {
    name: '@devtrack/config',
    tagKey: 'ecosystemPage.packages.configTag',
    summaryKey: 'ecosystemPage.packages.configSummary',
    icon: Wrench,
  },
] as const;

const TECH_ROLE_KEYS: Record<string, string> = {
  typescript: 'ecosystemPage.techRoles.typescript',
  nextjs: 'ecosystemPage.techRoles.nextjs',
  react: 'ecosystemPage.techRoles.react',
  nestjs: 'ecosystemPage.techRoles.nestjs',
  mongodb: 'ecosystemPage.techRoles.mongodb',
  electron: 'ecosystemPage.techRoles.electron',
  tailwind: 'ecosystemPage.techRoles.tailwind',
  github: 'ecosystemPage.techRoles.github',
  python: 'ecosystemPage.techRoles.python',
  go: 'ecosystemPage.techRoles.go',
  rust: 'ecosystemPage.techRoles.rust',
  vue: 'ecosystemPage.techRoles.vue',
  nodejs: 'ecosystemPage.techRoles.nodejs',
  docker: 'ecosystemPage.techRoles.docker',
};

const INFRA_CARDS = [
  {
    icon: Server,
    badgeKey: 'ecosystemPage.infra.apiBadge',
    titleKey: 'ecosystemPage.infra.apiTitle',
    summaryKey: 'ecosystemPage.infra.apiSummary',
  },
  {
    icon: Database,
    badgeKey: 'ecosystemPage.infra.dataBadge',
    titleKey: 'ecosystemPage.infra.dataTitle',
    summaryKey: 'ecosystemPage.infra.dataSummary',
  },
  {
    icon: ShieldCheck,
    badgeKey: 'ecosystemPage.infra.supplyBadge',
    titleKey: 'ecosystemPage.infra.supplyTitle',
    summaryKey: 'ecosystemPage.infra.supplySummary',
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
            {t('ecosystemPage.hero.badge')}
          </span>
          <h1 className="font-mono text-3xl font-black leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            {t('ecosystemPage.hero.titleLead')}{' '}
            <span className="text-primary">{t('ecosystemPage.hero.titleAccent')}</span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
            {t('ecosystemPage.hero.subtitle')}
          </p>

          {/* Compact Visual Topology Bar */}
          <div className="mx-auto mt-6 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card/85 px-3.5 py-2.5 font-mono text-[11px] text-foreground shadow-lg backdrop-blur-md sm:gap-2.5 sm:px-5 sm:py-3 sm:text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 sm:px-3 sm:py-1.5">
              <Layers className="h-3.5 w-3.5 text-primary" />
              {t('ecosystemPage.hero.topologyClients')}
            </span>
            <span className="text-primary">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 sm:px-3 sm:py-1.5">
              <Boxes className="h-3.5 w-3.5 text-primary" />
              {t('ecosystemPage.hero.topologyPackages')}
            </span>
            <span className="text-primary">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/12 px-2.5 py-1 font-semibold text-primary sm:px-3 sm:py-1.5">
              <Server className="h-3.5 w-3.5" />
              {t('ecosystemPage.hero.topologyApi')}
            </span>
            <span className="text-primary">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 sm:px-3 sm:py-1.5">
              <Database className="h-3.5 w-3.5 text-primary" />
              {t('ecosystemPage.hero.topologyDb')}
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
              <span>{t('ecosystemPage.hero.exploreClients')}</span>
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
            {t('ecosystemPage.clientsSection.eyebrow')}
          </p>
          <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t('ecosystemPage.clientsSection.heading')}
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
                  <span className="relative z-10 truncate">{t(item.tabKey)}</span>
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
                    {t(client.badgeKey)}
                  </span>
                  <span className="inline-flex rounded-full border border-border/80 bg-elevated/70 px-2.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                    {client.workspacePath}
                  </span>
                </div>
                <h3 className="font-mono text-2xl font-bold text-foreground sm:text-3xl">
                  {t(client.titleKey)}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {t(client.summaryKey)}
                </p>
                <ul className="space-y-2 border-t border-border/70 pt-4 font-mono text-xs text-foreground/90">
                  {client.specKeys.map((specKey) => (
                    <li key={specKey} className="flex items-center gap-2.5">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{t(specKey)}</span>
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
                    <span className="truncate text-muted-foreground">{t(client.tabKey)}</span>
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
                              {t('ecosystemPage.preview.focus')}
                            </p>
                            <p className="mt-1 text-base font-black text-primary sm:text-lg">92</p>
                          </div>
                          <div className="rounded-xl border border-border bg-card p-2.5 sm:p-3">
                            <p className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                              {t('ecosystemPage.preview.commits')}
                            </p>
                            <p className="mt-1 text-base font-black text-foreground sm:text-lg">
                              412
                            </p>
                          </div>
                          <div className="rounded-xl border border-border bg-card p-2.5 sm:p-3">
                            <p className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                              {t('ecosystemPage.preview.routes')}
                            </p>
                            <p className="mt-1 text-base font-black text-foreground sm:text-lg">
                              38
                            </p>
                          </div>
                        </div>
                        <div className="rounded-xl border border-primary/30 bg-primary/8 px-3 py-2.5 text-[11px] text-foreground sm:px-3.5 sm:text-xs">
                          {t('ecosystemPage.preview.themeBanner')}
                        </div>
                      </div>
                    ) : client.id === 'desktop' ? (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">{t('ecosystemPage.preview.bridge')}</span>
                          <span className="inline-flex items-center gap-1.5 font-bold text-primary">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            {t('ecosystemPage.preview.online')}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">{t('ecosystemPage.preview.offlineQueue')}</span>
                          <span className="text-muted-foreground">{t('ecosystemPage.preview.queueStatus')}</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">{t('ecosystemPage.preview.focusOverlayTimer')}</span>
                          <span className="font-bold text-primary">24:18</span>
                        </div>
                      </div>
                    ) : client.id === 'browser' ? (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">github.com</span>
                          <span className="font-bold text-primary">{t('ecosystemPage.preview.allowed')}</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-foreground">docs.nestjs.com</span>
                          <span className="font-bold text-primary">{t('ecosystemPage.preview.allowed')}</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 sm:px-3.5">
                          <span className="text-muted-foreground">{t('ecosystemPage.preview.incognitoWindows')}</span>
                          <span className="text-muted-foreground">{t('ecosystemPage.preview.blocked')}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="rounded-xl border border-border bg-card p-3 sm:p-3.5">
                          <p className="text-[10px] text-primary">{t('ecosystemPage.preview.ideHeartbeat')}</p>
                          <p className="mt-1.5 text-foreground">workspace: &quot;devtrack&quot;</p>
                          <p className="text-muted-foreground">
                            languageId: &quot;typescript&quot;
                          </p>
                          <p className="text-muted-foreground">branch: &quot;main&quot;</p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-primary/30 bg-primary/8 px-3 py-2 sm:px-3.5">
                          <span className="text-foreground">{t('ecosystemPage.preview.statusBar')}</span>
                          <span className="font-semibold text-primary">{t('ecosystemPage.preview.statusBarValue')}</span>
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
                    {t(pkg.tagKey)}
                  </span>
                </div>
                <p className="mt-3 truncate font-mono text-xs font-bold text-foreground">
                  {pkg.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t(pkg.summaryKey)}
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
              {t('ecosystemPage.techStack.eyebrow')}
            </p>
            <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              {t('ecosystemPage.techStack.heading')}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs text-muted-foreground sm:text-sm">
              {t('ecosystemPage.techStack.subtitle')}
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
                    {TECH_ROLE_KEYS[selectedTechItem.id]
                      ? t(TECH_ROLE_KEYS[selectedTechItem.id])
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTech(null)}
                  className="shrink-0 cursor-pointer rounded-lg border border-border/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {t('ecosystemPage.techStack.clear')}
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
              {t('ecosystemPage.infra.eyebrow')}
            </p>
            <h2 className="mt-1.5 font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {t('ecosystemPage.infra.heading')}
            </h2>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            {t('ecosystemPage.infra.meta')}
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {INFRA_CARDS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal
                key={item.titleKey}
                delay={idx * 0.05}
                className="rounded-2xl border border-border/80 bg-card/85 p-5 transition-colors hover:border-primary/45"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="rounded-full border border-border/80 bg-elevated/70 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {t(item.badgeKey)}
                  </span>
                </div>
                <h3 className="mt-3 font-mono text-sm font-bold text-foreground">
                  {t(item.titleKey)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {t(item.summaryKey)}
                </p>
              </ScrollReveal>
            );
          })}
        </div>
      </section>
      </ScrollStage>

      <LandingNextPageBanner
        eyebrow={t('ecosystemPage.nextBanner.eyebrow')}
        title={t('ecosystemPage.nextBanner.title')}
        description={t('ecosystemPage.nextBanner.description')}
        nextHref="/"
        nextLabel={t('ecosystemPage.nextBanner.nextLabel')}
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
