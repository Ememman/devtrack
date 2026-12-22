'use client';

import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NumberPopIn, Tilt3DCard } from '@/components/ui/craft-transitions';
import { cn } from '@/lib/utils';

interface StatisticCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: ReactNode;
  accentClassName?: string;
}

export function StatisticCard({
  title,
  value,
  subtitle,
  icon,
  accentClassName,
}: StatisticCardProps) {
  return (
    <Tilt3DCard maxTilt={4}>
      <Card className="group relative h-full overflow-hidden border-border/85 bg-card/90 transition-all duration-200 hover:border-primary/45 hover:shadow-[0_14px_34px_-16px_rgba(255,113,51,0.32)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-primary/0 blur-2xl transition-colors duration-300 group-hover:bg-primary/15"
        />
        <CardHeader className="relative flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {title}
          </CardTitle>
          <div
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-elevated/80 text-muted-foreground transition-all duration-200 group-hover:border-primary/45 group-hover:bg-primary/12 group-hover:text-primary',
              accentClassName,
            )}
          >
            {icon}
          </div>
        </CardHeader>
        <CardContent className="relative">
          <div className="text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
            <NumberPopIn value={value} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">{subtitle}</p>
        </CardContent>
      </Card>
    </Tilt3DCard>
  );
}
