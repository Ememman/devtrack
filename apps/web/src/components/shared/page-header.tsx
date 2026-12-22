'use client';

import type { ReactNode } from 'react';
import {
  BackButton,
  QuickNavPill,
  type NavLinkItem,
} from '@/components/shared/back-button';
import { TextReveal } from '@/components/ui/craft-transitions';

interface PageHeaderProps {
  title: string;
  description?: string;
  kicker?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  backLink?: NavLinkItem;
  quickLinks?: NavLinkItem[];
}

export function PageHeader({
  title,
  description,
  kicker,
  badge,
  actions,
  backLink,
  quickLinks,
}: PageHeaderProps) {
  return (
    <div className="space-y-4">
      {backLink || (quickLinks && quickLinks.length > 0) ? (
        <nav
          aria-label="Page navigation"
          className="flex flex-wrap items-center gap-2"
        >
          {backLink ? (
            <BackButton href={backLink.href} label={backLink.label} />
          ) : null}
          {quickLinks?.map((item) => (
            <QuickNavPill key={item.href} href={item.href} label={item.label} />
          ))}
        </nav>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <TextReveal className="min-w-0 flex-1">
          {kicker ? (
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
              {kicker}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
              {title}
            </h1>
            {badge}
          </div>
          {description ? (
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </TextReveal>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      <div className="h-[1.5px] w-full rounded-full bg-gradient-to-r from-primary via-primary/55 to-transparent" />
    </div>
  );
}
