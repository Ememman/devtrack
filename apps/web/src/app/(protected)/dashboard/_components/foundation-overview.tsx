'use client';

import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import {
  Clock,
  FolderGit2,
  GitCommitHorizontal,
  Laptop,
  ShieldCheck,
} from 'lucide-react';
import { StatisticCard } from '@/components/shared/statistic-card';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function FoundationOverview() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatisticCard
          title="GitHub Repositories"
          value="—"
          subtitle="Connect GitHub in Phase 2 (24/7 sync)"
          icon={<FolderGit2 className="h-4 w-4" />}
          accentClassName="text-sky-400"
        />
        <StatisticCard
          title="Tracked Commits"
          value="—"
          subtitle="Awaiting GitHub historical backfill"
          icon={<GitCommitHorizontal className="h-4 w-4" />}
          accentClassName="text-sky-400"
        />
        <StatisticCard
          title="Productive Hours"
          value="—"
          subtitle="Awaiting Electron companion (Phase 4)"
          icon={<Laptop className="h-4 w-4" />}
          accentClassName="text-emerald-400"
        />
        <StatisticCard
          title="Focus & Idle Time"
          value="—"
          subtitle="Idle threshold: 5m (Phase 4 & 6)"
          icon={<Clock className="h-4 w-4" />}
          accentClassName="text-amber-400"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-border/70 bg-card/80">
          <CardHeader>
            <CardTitle>Default Desktop Working Schedule</CardTitle>
            <CardDescription>
              Applies only to desktop & browser tracking ({DEFAULT_WORKING_SCHEDULE.timezone}). GitHub sync runs 24/7.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border/50 text-xs">
              {DEFAULT_WORKING_SCHEDULE.windows.map((win) => (
                <div
                  key={win.day}
                  className="flex items-center justify-between py-2"
                >
                  <span className="capitalize text-foreground">{win.day}</span>
                  {win.enabled ? (
                    <span className="font-mono text-emerald-400">
                      {win.startTime} – {win.endTime}
                    </span>
                  ) : (
                    <Badge variant="neutral">Disabled</Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/80">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Privacy & Integrity Guarantees
            </CardTitle>
            <CardDescription>
              Core rules enforced across every DevTrack module
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  <strong className="text-foreground">Real data only:</strong> No
                  placeholder metrics or simulated desktop activity.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                <span>
                  <strong className="text-foreground">24/7 GitHub independence:</strong>{' '}
                  Commits, PRs, issues, and merges sync regardless of working hours.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-purple-400" />
                <span>
                  <strong className="text-foreground">Zero surveillance:</strong>{' '}
                  Never captures keystrokes, screenshots, passwords, or source code.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>
                  <strong className="text-foreground">Accurate time accounting:</strong>{' '}
                  Mutually exclusive foreground segments and separate idle tracking.
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
