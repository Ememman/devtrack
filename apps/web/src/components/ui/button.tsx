import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'dt-btn dt-btn-primary bg-primary text-primary-foreground',
        stroke: 'dt-btn dt-btn-stroke',
        surface: 'dt-btn dt-btn-surface',
        emberGhost: 'dt-btn dt-btn-ember-ghost',
        destructive:
          'dt-btn dt-btn-destructive bg-destructive text-destructive-foreground',
        outline:
          'dt-btn dt-btn-outline border border-border bg-card text-foreground hover:bg-elevated/90',
        secondary:
          'dt-btn dt-btn-secondary border border-transparent bg-elevated text-foreground hover:border-border/90 hover:bg-elevated/80',
        ghost:
          'dt-btn dt-btn-ghost text-muted-foreground hover:bg-elevated/80 hover:text-foreground',
        link: 'dt-btn-link text-primary transition-colors hover:text-primary-hover',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-11 rounded-lg px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
