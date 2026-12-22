'use client';

import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Circle, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LearnMoreHover, NumberPopIn, SuccessCheck } from '@/components/ui/craft-transitions';
import { cn } from '@/lib/utils';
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
    <Card className="relative overflow-hidden border-primary/25 bg-gradient-to-br from-card via-card to-primary/[0.06]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 h-36 w-36 rounded-full bg-primary/12 blur-3xl"
      />
      <CardHeader className="relative pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-primary/35 bg-primary/12 text-primary">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm">Setup Health &amp; Onboarding</CardTitle>
              <CardDescription className="text-xs">
                <NumberPopIn value={data.completedCount} /> of {data.totalCount} core integrations ready (
                <NumberPopIn value={`${data.completionPercentage}%`} />)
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
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/70 text-muted-foreground transition-colors hover:border-primary/45 hover:text-foreground"
            >
              {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${data.completionPercentage}%` }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-gradient-to-r from-primary to-amber-400"
          />
        </div>
      </CardHeader>

      <AnimatePresence initial={false}>
        {!collapsed ? (
          <motion.div
            key="checklist-grid"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <CardContent className="grid gap-2.5 pt-0 sm:grid-cols-2 lg:grid-cols-5">
              {data.steps.map((step, idx) => (
                <Link
                  key={step.id}
                  href={step.href}
                  className={cn(
                    'group flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-xs transition-all duration-150 hover:-translate-y-0.5',
                    step.done
                      ? 'border-emerald-500/25 bg-emerald-500/[0.04] hover:border-emerald-500/45'
                      : 'border-border/80 bg-surface/70 hover:border-primary/45 hover:bg-elevated/60',
                  )}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-muted-foreground">
                        0{idx + 1}
                      </span>
                      {step.done ? (
                        <SuccessCheck size={15} />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-muted-foreground/70" />
                      )}
                    </div>
                    <p className="font-semibold text-foreground">{step.title}</p>
                    <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                      {step.detail}
                    </p>
                  </div>
                  <LearnMoreHover className="text-[11px]">
                    {step.done ? 'Review' : 'Configure'}
                  </LearnMoreHover>
                </Link>
              ))}
            </CardContent>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Card>
  );
}
