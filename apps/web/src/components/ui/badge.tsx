import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary/15 text-primary',
        productive: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400',
        distracting: 'border-rose-500/30 bg-rose-500/15 text-rose-400',
        development: 'border-sky-500/30 bg-sky-500/15 text-sky-400',
        neutral: 'border-zinc-500/30 bg-zinc-500/15 text-zinc-400',
        idle: 'border-amber-500/30 bg-amber-500/15 text-amber-400',
        wrapped: 'border-purple-500/30 bg-purple-500/15 text-purple-400',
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
