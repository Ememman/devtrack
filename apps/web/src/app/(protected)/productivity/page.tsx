'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { useQuery } from '@tanstack/react-query';
import { Activity, AlertTriangle, Clock, Gauge, Shuffle } from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { StatisticCard } from '@/components/shared/statistic-card';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export default function ProductivityPage() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const { data: summary, isLoading } = useQuery({
    queryKey: ['productivity', period],
    queryFn: () => devtrackService.getProductivity(period),
  });

  const { data: apps } = useQuery({
    queryKey: ['productivity', 'applications'],
    queryFn: () => devtrackService.getApplicationsBreakdown(),
  });

  const pieData = summary
    ? [
        { name: 'Productive', value: Math.round(summary.productiveSeconds / 60), color: '#10b981' },
        { name: 'Distracting', value: Math.round(summary.distractingSeconds / 60), color: '#f43f5e' },
        { name: 'Neutral', value: Math.round(summary.neutralSeconds / 60), color: '#71717a' },
        { name: 'Idle', value: Math.round(summary.idleSeconds / 60), color: '#f59e0b' },
      ].filter((d) => d.value > 0)
    : [];

  const topAppsChart = (apps ?? []).slice(0, 8).map((a) => ({
    name: a.name,
    minutes: Math.round(a.totalSeconds / 60),
    classification: a.classification,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Productivity & Distraction Analytics"
        description="Calculated exclusively from foreground activity segments during scheduled hours. Idle time is never counted as productive or distracting."
        actions={
          <div className="flex rounded-lg border border-border p-1">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  period === p
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      {isLoading || !summary ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
          <LoadingSkeleton className="h-28" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatisticCard
              title="Productivity Score"
              value={`${summary.productivityPercentage}%`}
              subtitle={summary.methodology}
              icon={<Gauge className="h-4 w-4" />}
              accentClassName="text-emerald-400"
            />
            <StatisticCard
              title="Productive Active"
              value={formatDurationSeconds(summary.productiveSeconds)}
              subtitle={`Longest session: ${formatDurationSeconds(summary.longestProductiveSessionSeconds)}`}
              icon={<Activity className="h-4 w-4" />}
              accentClassName="text-emerald-400"
            />
            <StatisticCard
              title="Distraction Time"
              value={formatDurationSeconds(summary.distractingSeconds)}
              subtitle={`${summary.distractionSessionsCount} sessions · avg ${formatDurationSeconds(summary.averageDistractionSeconds)}`}
              icon={<AlertTriangle className="h-4 w-4" />}
              accentClassName="text-rose-400"
            />
            <StatisticCard
              title="App Switches & Idle"
              value={`${summary.totalSwitches} switches`}
              subtitle={`Idle: ${formatDurationSeconds(summary.idleSeconds)} · Prod→Dist: ${summary.productiveToDistractingSwitches}`}
              icon={<Shuffle className="h-4 w-4" />}
              accentClassName="text-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="border-border/70 bg-card/80">
              <CardHeader>
                <CardTitle>Time Distribution (Minutes)</CardTitle>
                <CardDescription>
                  Background audio ({formatDurationSeconds(summary.backgroundAudioSeconds)}) is tracked separately and never penalized.
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {pieData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    No foreground segments recorded for this {period} window yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/80">
              <CardHeader>
                <CardTitle>Top Applications &amp; Websites (Minutes)</CardTitle>
                <CardDescription>
                  Combined desktop foreground apps and browser hostnames
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {topAppsChart.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Start the Electron desktop companion to collect real application usage.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topAppsChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272f" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#a1a1aa' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#a1a1aa' }} />
                      <Tooltip />
                      <Bar dataKey="minutes" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/70 bg-card/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-sky-400" />
                Application Usage Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!apps || apps.length === 0 ? (
                <p className="text-xs text-muted-foreground">No tracked application usage yet.</p>
              ) : (
                <div className="divide-y divide-border/50 text-xs">
                  {apps.map((app) => (
                    <div key={`${app.source}-${app.name}`} className="flex items-center justify-between py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{app.name}</span>
                        <Badge variant="outline">{app.source}</Badge>
                        <Badge
                          variant={
                            app.classification === 'productive'
                              ? 'productive'
                              : app.classification === 'distracting'
                                ? 'distracting'
                                : 'neutral'
                          }
                        >
                          {app.classification}
                        </Badge>
                      </div>
                      <span className="font-mono text-muted-foreground">
                        {formatDurationSeconds(app.totalSeconds)} ({app.sessions} segments)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
