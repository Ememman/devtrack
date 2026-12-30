'use client';

import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { useI18n } from '@/providers/i18n-provider';

export default function ProtectedRouteLoading() {
  const { t } = useI18n();

  return (
    <div
      aria-busy="true"
      aria-label={t('errors.loadingPageAria')}
      className="w-full space-y-6"
    >
      <LoadingSkeleton className="h-14 w-2/3" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
        <LoadingSkeleton className="h-28" />
      </div>
      <LoadingSkeleton className="h-64" />
    </div>
  );
}
