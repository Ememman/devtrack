import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-primary/25 bg-primary/12 text-primary',
        productive:
          'border-[color:var(--success)]/30 bg-[color:var(--success)]/12 text-[color:var(--success)]',
        distracting:
          'border-[color:var(--danger)]/30 bg-[color:var(--danger)]/12 text-[color:var(--danger)]',
        development:
          'border-[color:var(--info)]/30 bg-[color:var(--info)]/12 text-[color:var(--info)]',
        neutral:
          'border-border bg-elevated text-muted-foreground',
        idle:
          'border-[color:var(--warning)]/30 bg-[color:var(--warning)]/12 text-[color:var(--warning)]',
        wrapped:
          'border-[color:var(--activity-background)]/35 bg-[color:var(--activity-background)]/12 text-[color:var(--activity-background)]',
        outline: 'border-border text-muted-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
