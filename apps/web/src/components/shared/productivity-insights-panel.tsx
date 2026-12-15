'use client';

import { useQuery } from '@tanstack/react-query';
import { Flame, Gauge, Layers, Shuffle, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export function ProductivityInsightsPanel() {
  const { data } = useQuery({
    queryKey: ['productivity-insights'],
    queryFn: () => devtrackService.getProductivityInsights(),
    staleTime: 60_000,
  });

  if (!data) return null;

  const maxHourMin = Math.max(
    1,
    ...data.bestHoursHeatmap.map((h) => h.productiveMinutes),
  );

  const deltaUp = data.weekOverWeek.deltaPercent >= 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Focus Score (7d)
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {data.focusScore}
                <span className="text-xs font-normal text-muted-foreground"> / 100</span>
              </p>
            </div>
            <Gauge className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Deep-Work Blocks
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {data.deepWorkBlocksCount}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  ({data.deepWorkMinutes}m)
                </span>
              </p>
            </div>
            <Layers className="h-5 w-5 text-[color:var(--success)]" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Week-over-Week
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <p className="text-2xl font-bold text-foreground">
                  {deltaUp ? '+' : ''}
                  {data.weekOverWeek.deltaPercent}%
                </p>
                {deltaUp ? (
                  <TrendingUp className="h-4 w-4 text-[color:var(--success)]" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-[color:var(--danger)]" />
                )}
              </div>
            </div>
            <Badge variant="outline" className="text-[11px]">
              {data.weekOverWeek.currentProductiveMinutes}m vs {data.weekOverWeek.previousProductiveMinutes}m
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Streak &amp; Switches
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {data.currentStreakDays}d
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  · {data.contextSwitches} switches
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1 text-primary">
              <Flame className="h-4 w-4" />
              <Shuffle className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">Best-Hours Focus Heatmap ({data.timezone})</CardTitle>
              <CardDescription className="text-xs">
                {data.weeklyDigestSummary}
              </CardDescription>
            </div>
            {data.bestHour !== null && (
              <Badge variant="productive">
                Peak Hour: {String(data.bestHour).padStart(2, '0')}:00
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div
            role="img"
            aria-label="24-hour productive minutes heatmap by hour of day"
            className="grid grid-cols-12 gap-1.5 sm:grid-cols-24"
          >
            {data.bestHoursHeatmap.map((slot) => {
              const intensity = slot.productiveMinutes / maxHourMin;
              const bg =
                slot.productiveMinutes === 0
                  ? 'bg-elevated/60'
                  : intensity > 0.75
                    ? 'bg-primary'
                    : intensity > 0.4
                      ? 'bg-primary/65'
                      : 'bg-primary/30';
              return (
                <div
                  key={slot.hour}
                  title={`${String(slot.hour).padStart(2, '0')}:00 — ${slot.productiveMinutes}m productive, ${slot.distractingMinutes}m distracting`}
                  className="flex flex-col items-center gap-1"
                >
                  <div className={`h-8 w-full rounded-md border border-border/50 transition-colors ${bg}`} />
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {slot.hour % 3 === 0 ? String(slot.hour).padStart(2, '0') : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
