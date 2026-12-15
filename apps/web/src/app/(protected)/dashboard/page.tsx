'use client';

import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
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
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Layout:
        </span>
        <div
          role="group"
          aria-label="Dashboard density"
          className="inline-flex rounded-lg border border-border bg-card p-0.5"
        >
          {(['comfortable', 'compact'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => updatePrefs({ ...prefs, density: mode })}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors',
                prefs.density === mode
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {mode}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => updatePrefs({ ...prefs, showChecklist: !prefs.showChecklist })}
          className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {prefs.showChecklist ? 'Hide Checklist' : 'Show Checklist'}
        </button>
      </div>

      {prefs.showChecklist && <SetupHealthChecklist />}
      <FoundationOverview />
    </div>
  );
}
