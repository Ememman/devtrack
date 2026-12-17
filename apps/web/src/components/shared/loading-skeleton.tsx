'use client';

import { OrganicShimmer } from '@/components/ui/craft-transitions';
import { cn } from '@/lib/utils';

interface LoadingSkeletonProps {
  className?: string;
  count?: number;
  height?: number | string;
}

export function LoadingSkeleton({
  className,
  count = 1,
  height,
}: LoadingSkeletonProps) {
  if (count > 1) {
    return (
      <div className="space-y-2.5" aria-hidden="true">
        {Array.from({ length: count }).map((_, i) => (
          <OrganicShimmer
            key={i}
            className={cn('w-full', className)}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      style={height ? { height } : undefined}
      className={cn('w-full overflow-hidden rounded-xl', className)}
      aria-hidden="true"
    >
      <OrganicShimmer className="h-full min-h-4 w-full" />
    </div>
  );
}
