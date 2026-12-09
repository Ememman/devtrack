'use client';

import Skeleton from 'react-loading-skeleton';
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
  return (
    <div className={cn('w-full overflow-hidden rounded-xl', className)} aria-hidden="true">
      <Skeleton
        count={count}
        height={height ?? '100%'}
        className="block h-full w-full"
        containerClassName="block h-full w-full leading-none"
      />
    </div>
  );
}
