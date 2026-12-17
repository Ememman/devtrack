'use client';

import type { ReactNode } from 'react';
import { TextReveal } from '@/components/ui/craft-transitions';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TextReveal>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </TextReveal>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {/* Crisp Obsidian Ember orange divider line */}
      <div className="h-[1.5px] w-full bg-gradient-to-r from-primary via-primary/60 to-primary/15" />
    </div>
  );
}
