'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Circle, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export function SetupHealthChecklist() {
  const [collapsed, setCollapsed] = useState(false);

  const { data } = useQuery({
    queryKey: ['setup-health'],
    queryFn: () => devtrackService.getSetupHealth(),
    staleTime: 60_000,
  });

  if (!data) return null;
  if (data.completionPercentage === 100 && collapsed) return null;

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card via-card to-primary/[0.04]">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <div>
              <CardTitle className="text-sm">Setup Health &amp; Onboarding Checklist</CardTitle>
              <CardDescription className="text-xs">
                {data.completedCount} of {data.totalCount} core integrations ready ({data.completionPercentage}%)
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={data.completionPercentage === 100 ? 'productive' : 'outline'}>
              {data.completionPercentage === 100 ? 'All Set' : `${data.completionPercentage}%`}
            </Badge>
            <button
              type="button"
              aria-label={collapsed ? 'Expand setup checklist' : 'Collapse setup checklist'}
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-md border border-border p-1 text-muted-foreground hover:bg-elevated hover:text-foreground"
            >
              {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${data.completionPercentage}%` }}
          />
        </div>
      </CardHeader>

      {!collapsed && (
        <CardContent className="grid gap-2 pt-0 sm:grid-cols-2 lg:grid-cols-5">
          {data.steps.map((step) => (
            <Link
              key={step.id}
              href={step.href}
              className="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-surface/70 p-3 text-xs transition-colors hover:border-primary/40 hover:bg-elevated/60"
            >
              <div className="flex items-start gap-2">
                {step.done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--success)]" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{step.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                    {step.detail}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                {step.done ? 'Review' : 'Configure'}
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </CardContent>
      )}
    </Card>
  );
}
