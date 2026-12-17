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
    <Tilt3DCard maxTilt={5}>
      <Card className="h-full border-border bg-card transition-all duration-150 hover:border-primary/45 hover:shadow-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {title}
          </CardTitle>
          <div
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-elevated text-muted-foreground',
              accentClassName,
            )}
          >
            {icon}
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold tracking-tight text-foreground">
            <NumberPopIn value={value} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        </CardContent>
      </Card>
    </Tilt3DCard>
  );
}
