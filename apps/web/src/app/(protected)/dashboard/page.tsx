'use client';

import { motion } from 'framer-motion';
import { Eye, EyeOff, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AttentionInboxWidget } from '@/components/shared/attention-inbox-widget';
import { SetupHealthChecklist } from '@/components/shared/setup-health-checklist';
import { cn } from '@/lib/utils';
import { FoundationOverview } from './_components/foundation-overview';

const DASHBOARD_PREFS_KEY = 'devtrack_dashboard_layout_v1';

interface DashboardLayoutPrefs {
  density: 'comfortable' | 'compact';
  showChecklist: boolean;
}

export default function DashboardPage() {
  const [prefs, setPrefs] = useState<DashboardLayoutPrefs>({
    density: 'comfortable',
    showChecklist: true,
  });

  useEffect(() => {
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

  return (
    <div
      className={cn(
        'w-full',
        prefs.density === 'compact' ? 'space-y-4' : 'space-y-6',
      )}
    >
      <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
          Layout
        </span>
        <div
          role="group"
          aria-label="Dashboard density"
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
                  'relative cursor-pointer rounded-lg px-3 py-1 text-[11px] font-medium capitalize transition-colors',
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
                <span className="relative z-10">{mode}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => updatePrefs({ ...prefs, showChecklist: !prefs.showChecklist })}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card/90 px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/45 hover:text-foreground"
        >
          {prefs.showChecklist ? (
            <EyeOff className="h-3 w-3 text-primary" />
          ) : (
            <Eye className="h-3 w-3 text-primary" />
          )}
          {prefs.showChecklist ? 'Hide Checklist' : 'Show Checklist'}
        </button>
      </div>

      {prefs.showChecklist && <SetupHealthChecklist />}
      <AttentionInboxWidget />
      <FoundationOverview />
    </div>
  );
}
