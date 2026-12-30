'use client';

import { motion } from 'framer-motion';
import { Eye, EyeOff, FlaskConical, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AttentionInboxWidget } from '@/components/shared/attention-inbox-widget';
import { SetupHealthChecklist } from '@/components/shared/setup-health-checklist';
import { readDemoMode, writeDemoMode } from '@/lib/demo-mode';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { FoundationOverview } from './_components/foundation-overview';

const DASHBOARD_PREFS_KEY = 'devtrack_dashboard_layout_v1';

interface DashboardLayoutPrefs {
  density: 'comfortable' | 'compact';
  showChecklist: boolean;
}

export default function DashboardPage() {
  const { t } = useI18n();
  const [prefs, setPrefs] = useState<DashboardLayoutPrefs>({
    density: 'comfortable',
    showChecklist: true,
  });
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    setDemoMode(readDemoMode());
    try {
      const raw = localStorage.getItem(DASHBOARD_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DashboardLayoutPrefs>;
        setPrefs({
          density: parsed.density === 'compact' ? 'compact' : 'comfortable',
          showChecklist: parsed.showChecklist !== false,
        });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const updatePrefs = (next: DashboardLayoutPrefs) => {
    setPrefs(next);
    try {
      localStorage.setItem(DASHBOARD_PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const toggleDemoMode = (next: boolean) => {
    setDemoMode(next);
    writeDemoMode(next);
  };

  return (
    <div
      className={cn(
        'w-full',
        prefs.density === 'compact' ? 'space-y-4' : 'space-y-6',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:justify-end">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
            <span className="hidden sm:inline">{t('dashboardPage.layout')}</span>
          </span>
          <div
            role="group"
            aria-label={t('dashboardPage.densityAria')}
            className="inline-flex rounded-xl border border-border bg-card/90 p-0.5"
          >
            {(['comfortable', 'compact'] as const).map((mode) => {
              const active = prefs.density === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updatePrefs({ ...prefs, density: mode })}
                  className={cn(
                    'relative cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:px-3 sm:py-1',
                    active
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="dashboard-density-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-primary shadow-xs shadow-primary/35"
                    />
                  ) : null}
                  <span className="relative z-10">{t(`dashboardPage.density.${mode}`)}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => updatePrefs({ ...prefs, showChecklist: !prefs.showChecklist })}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card/90 px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/45 hover:text-foreground sm:px-3"
          >
            {prefs.showChecklist ? (
              <EyeOff className="h-3 w-3 text-primary" />
            ) : (
              <Eye className="h-3 w-3 text-primary" />
            )}
            {prefs.showChecklist ? t('dashboardPage.hideChecklist') : t('dashboardPage.showChecklist')}
          </button>
          <button
            type="button"
            onClick={() => toggleDemoMode(!demoMode)}
            className={cn(
              'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:px-3',
              demoMode
                ? 'border-warning/60 bg-warning/15 text-foreground'
                : 'border-border bg-card/90 text-muted-foreground hover:border-primary/45 hover:text-foreground',
            )}
          >
            <FlaskConical className="h-3 w-3 text-primary" />
            {demoMode ? t('dashboardPage.exitDemoMode') : t('dashboardPage.demoMode')}
          </button>
        </div>
      </div>

      {demoMode ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warning/50 bg-warning/12 px-4 py-2.5 text-xs text-foreground"
        >
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 shrink-0 text-warning" />
            <span>
              <strong className="font-mono uppercase">{t('dashboardPage.demoBannerTitle')}</strong>{' '}
              {t('dashboardPage.demoBannerBody')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => toggleDemoMode(false)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-semibold text-foreground transition-colors hover:border-primary/50"
          >
            <X className="h-3 w-3" />
            {t('dashboardPage.exitDemo')}
          </button>
        </div>
      ) : null}

      {prefs.showChecklist && (
        <SetupHealthChecklist
          demoMode={demoMode}
          onEnableDemo={() => toggleDemoMode(true)}
        />
      )}
      <AttentionInboxWidget />
      <FoundationOverview demoMode={demoMode} />
    </div>
  );
}
