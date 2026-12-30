'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ScrollReveal, ScrollStage } from '@/components/landing/landing-interactive-sections';
import { LandingNextPageBanner, LandingShell } from '@/components/landing/landing-shell';
import { MovingSquaresGrid } from '@/components/landing/moving-squares-grid';
import { CraftCheckbox } from '@/components/ui/craft-transitions';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/providers/i18n-provider';

const STORED_ITEM_KEYS = [
  'privacyArchPage.stored.item1',
  'privacyArchPage.stored.item2',
  'privacyArchPage.stored.item3',
  'privacyArchPage.stored.item4',
  'privacyArchPage.stored.item5',
];

const NEVER_STORED_ITEM_KEYS = [
  'privacyArchPage.neverStored.item1',
  'privacyArchPage.neverStored.item2',
  'privacyArchPage.neverStored.item3',
  'privacyArchPage.neverStored.item4',
  'privacyArchPage.neverStored.item5',
];

const SECURITY_STRIP = [
  {
    icon: KeyRound,
    titleKey: 'privacyArchPage.security.keyringTitle',
    summaryKey: 'privacyArchPage.security.keyringSummary',
  },
  {
    icon: Fingerprint,
    titleKey: 'privacyArchPage.security.passkeysTitle',
    summaryKey: 'privacyArchPage.security.passkeysSummary',
  },
  {
    icon: Lock,
    titleKey: 'privacyArchPage.security.loopbackTitle',
    summaryKey: 'privacyArchPage.security.loopbackSummary',
  },
  {
    icon: Trash2,
    titleKey: 'privacyArchPage.security.exportTitle',
    summaryKey: 'privacyArchPage.security.exportSummary',
  },
];

export default function PrivacyArchitecturePage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();

  const [dropSensitive, setDropSensitive] = useState(true);
  const [stripChatTitles, setStripChatTitles] = useState(true);
  const [maskAiRepos, setMaskAiRepos] = useState(true);

  const previewJson = useMemo(
    () =>
      JSON.stringify(
        {
          schemaVersion: '1.0',
          scope: 'weekly_recap',
          windowDays: 7,
          github: {
            commits: 24,
            prsMerged: 5,
            topRepositories: [
              { name: maskAiRepos ? 'repo-1' : 'client-secret/billing-api', commits: 16 },
              { name: maskAiRepos ? 'repo-2' : 'ememman/devtrack', commits: 8 },
            ],
          },
          productivity: {
            trackedProductiveHours: 29.5,
            avgFocusScore: 88,
          },
        },
        null,
        2,
      ),
    [maskAiRepos],
  );

  const simulatedHash = maskAiRepos ? '9f8a4c2d81b0…e71b' : '3c1d7e9a44f2…a209';

  return (
    <LandingShell>
      {/* Full-Viewport Editorial Hero */}
      <ScrollStage variant="hero">
      <section className="relative flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center overflow-hidden border-b border-border/70 px-4 py-14 text-center sm:min-h-[calc(100svh-4rem)] sm:px-6 sm:py-20">
        <MovingSquaresGrid squareSize={46} speed={0.26} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-105 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/14 blur-[120px] sm:h-100 sm:w-190 sm:blur-[150px]"
        />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto max-w-5xl space-y-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 font-mono text-[11px] font-semibold tracking-[0.2em] text-primary uppercase">
            {t('privacyArchPage.hero.badge')}
          </span>
          <h1 className="font-mono text-3xl font-black leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            {t('privacyArchPage.hero.titleLead')}{' '}
            <span className="text-primary">{t('privacyArchPage.hero.titleAccent')}</span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
            {t('privacyArchPage.hero.subtitle')}
          </p>
          <div className="mx-auto flex w-full max-w-xs flex-col items-stretch justify-center gap-2.5 pt-3 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <Link
              href="/privacy-policy"
              className="dt-btn dt-btn-stroke group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-8 text-sm font-semibold backdrop-blur-md sm:w-auto"
            >
              <span>{t('auth.privacyPolicy')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <Link
              href="/terms"
              className="dt-btn dt-btn-surface group inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-7 text-sm font-semibold backdrop-blur-md sm:w-auto"
            >
              <span>{t('auth.termsOfService')}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>
      </section>
      </ScrollStage>

      {/* Interactive Hook: Live Local Redaction & SHA-256 AI Preview Simulator */}
      <ScrollStage>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <ScrollReveal className="mb-10 max-w-2xl space-y-2">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
            <Eye className="h-3.5 w-3.5" />
            {t('privacyArchPage.simulator.eyebrow')}
          </p>
          <h2 className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t('privacyArchPage.simulator.heading')}
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Controls */}
          <ScrollReveal className="flex flex-col justify-between rounded-3xl border border-border/80 bg-card/90 p-6 shadow-xl lg:col-span-5">
            <div className="space-y-5">
              <div>
                <h3 className="font-mono text-sm font-bold text-foreground">
                  {t('privacyArchPage.simulator.controlsTitle')}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t('privacyArchPage.simulator.controlsDesc')}
                </p>
              </div>

              <div className="space-y-4 border-y border-border/70 py-5">
                <CraftCheckbox
                  checked={dropSensitive}
                  onChange={setDropSensitive}
                  label={t('privacyArchPage.simulator.checkDropSensitive')}
                />
                <CraftCheckbox
                  checked={stripChatTitles}
                  onChange={setStripChatTitles}
                  label={t('privacyArchPage.simulator.checkStripChat')}
                />
                <CraftCheckbox
                  checked={maskAiRepos}
                  onChange={setMaskAiRepos}
                  label={t('privacyArchPage.simulator.checkMaskRepos')}
                />
              </div>

              {/* Live Local Stream Preview */}
              <div className="space-y-2 font-mono text-xs">
                <p className="text-[10px] font-bold tracking-wider text-primary uppercase">
                  {t('privacyArchPage.simulator.streamLabel')}
                </p>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/70 px-3 py-2.5">
                  <span className="min-w-0 truncate text-foreground">
                    {dropSensitive
                      ? t('privacyArchPage.simulator.droppedValue')
                      : t('privacyArchPage.simulator.unfilteredValue')}
                  </span>
                  <span className="shrink-0 text-[10px] font-semibold text-primary">
                    {dropSensitive
                      ? t('privacyArchPage.simulator.neverSent')
                      : t('privacyArchPage.simulator.unfiltered')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/70 px-3 py-2.5">
                  <span className="min-w-0 truncate text-foreground">
                    {stripChatTitles
                      ? t('privacyArchPage.simulator.slackStripped')
                      : t('privacyArchPage.simulator.slackVisible')}
                  </span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">14m</span>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Right Live Sanitized AI JSON Inspector */}
          <ScrollReveal delay={0.06} className="min-w-0 lg:col-span-7">
            <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-primary/35 bg-card/95 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-elevated/60 px-4 py-3 font-mono text-[11px] sm:px-5 sm:py-3.5">
                <span className="font-bold text-foreground">
                  ai-summary.preview.json
                </span>
                <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                  SHA-256: {simulatedHash}
                </span>
              </div>
              <pre className="flex-1 overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-foreground sm:p-5 sm:text-xs">
                {previewJson}
              </pre>
              <div className="border-t border-border/70 bg-elevated/40 px-4 py-3 font-mono text-[11px] text-muted-foreground sm:px-5">
                {t('privacyArchPage.simulator.jsonFooter')}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
      </ScrollStage>

      {/* Clean Stored vs Never Stored Matrix */}
      <ScrollStage>
      <section className="border-y border-border/70 bg-card/30 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2">
          <ScrollReveal className="rounded-3xl border border-border/80 bg-card/90 p-6">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <h2 className="font-mono text-sm font-bold text-foreground">
                {t('privacyArchPage.matrix.storedTitle')}
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs text-foreground/90 sm:text-sm">
              {STORED_ITEM_KEYS.map((itemKey) => (
                <li key={itemKey} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                  <span>{t(itemKey)}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>

          <ScrollReveal delay={0.06} className="rounded-3xl border border-primary/35 bg-card/90 p-6">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-primary" />
              <h2 className="font-mono text-sm font-bold text-foreground">
                {t('privacyArchPage.matrix.neverStoredTitle')}
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs text-foreground/90 sm:text-sm">
              {NEVER_STORED_ITEM_KEYS.map((itemKey) => (
                <li key={itemKey} className="flex items-center gap-2.5">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{t(itemKey)}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>
        </div>
      </section>
      </ScrollStage>

      {/* Compact 4-Column Security Strip */}
      <ScrollStage>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SECURITY_STRIP.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal
                key={item.titleKey}
                delay={idx * 0.05}
                className="rounded-2xl border border-border/80 bg-card/85 p-5 transition-colors hover:border-primary/45"
              >
                <Icon className="h-5 w-5 text-primary" />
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
        eyebrow={t('privacyArchPage.nextBanner.eyebrow')}
        title={t('privacyArchPage.nextBanner.title')}
        description={t('privacyArchPage.nextBanner.description')}
        nextHref="/ecosystem"
        nextLabel={t('privacyArchPage.nextBanner.nextLabel')}
        secondaryHref={isAuthenticated ? '/dashboard' : '/register'}
        secondaryLabel={isAuthenticated ? t('landing.openDashboard') : t('landing.getStarted')}
      />
    </LandingShell>
  );
}
