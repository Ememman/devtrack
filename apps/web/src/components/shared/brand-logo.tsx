'use client';

import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  showSubtitle?: boolean;
  animated?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({
  className,
  showSubtitle = false,
  animated = true,
  size = 'md',
}: BrandLogoProps) {
  const dimensions =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className={cn('shrink-0', dimensions)}>
        <DevTrackLogo variant="badge" animated={animated} />
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-semibold tracking-tight text-foreground">
          Dev<span className="text-primary">Track</span>
        </span>
        {showSubtitle ? (
          <span className="text-[11px] text-muted-foreground">
            Developer Analytics
          </span>
        ) : null}
      </div>
    </div>
  );
}
