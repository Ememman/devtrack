'use client';

import type { ReactNode } from 'react';
import { BackButton, type BackLinkConfig } from '@/components/shared/back-button';
import { TextReveal } from '@/components/ui/craft-transitions';

interface PageHeaderProps {
  title: string;
  description?: string;
  kicker?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  backLink?: BackLinkConfig;
}

export function PageHeader({
  title,
  description,
  kicker,
  badge,
  actions,
  backLink,
}: PageHeaderProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {backLink ? (
            <BackButton
              href={backLink.href}
              label={backLink.label}
              useHistory={backLink.useHistory}
              className="mt-1"
            />
          ) : null}
          <TextReveal className="min-w-0 flex-1">
            {kicker ? (
              <p className="mb-1 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(255,113,51,0.75)]" />
                {kicker}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-[28px]">
                {title}
              </h1>
              {badge}
            </div>
            {description ? (
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {description}
              </p>
            ) : null}
          </TextReveal>
        </div>
        {actions ? (
          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">{actions}</div>
        ) : null}
      </div>
      <div className="h-[1.5px] w-full rounded-full bg-gradient-to-r from-primary via-primary/45 to-transparent" />
    </div>
  );
}
