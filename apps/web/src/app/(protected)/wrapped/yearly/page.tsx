'use client';

import { ArrowsRotateRight } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { WrappedStoryView } from '@/components/shared/wrapped-story-view';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function YearlyWrappedPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const toast = useToast();
  const currentYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(currentYear);

  const { data: report, isLoading } = useQuery({
    queryKey: ['wrapped', 'yearly', year],
    queryFn: () => devtrackService.getYearlyWrapped(year, false),
  });

  const refreshMutation = useMutation({
    mutationFn: () => devtrackService.getYearlyWrapped(year, true),
    onSuccess: (fresh) => {
      queryClient.setQueryData(['wrapped', 'yearly', year], fresh);
      toast.success(
        t('recapsPages.yearly.toastRefreshedTitle'),
        t('recapsPages.yearly.toastRefreshedDesc', { year }),
      );
    },
    onError: () => {
      toast.error(
        t('recapsPages.yearly.toastRefreshFailedTitle'),
        t('recapsPages.yearly.toastRefreshFailedDesc'),
      );
    },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.yearlyWrapped.kicker')}
        title={t('pages.yearlyWrapped.title')}
        description={t('pages.yearlyWrapped.description')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={t('recapsPages.yearly.prevYearAria')}
              disabled={year <= currentYear - 2}
              onClick={() => setYear((y) => Math.max(currentYear - 2, y - 1))}
              className="h-9 w-9"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <AnimatedSelect
              size="sm"
              value={String(year)}
              onChange={(val) => setYear(Number(val))}
              options={[currentYear, currentYear - 1, currentYear - 2].map((y) => ({
                value: String(y),
                label: String(y),
              }))}
              className="w-28"
              ariaLabel={t('recapsPages.monthly.selectYearAria')}
            />
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={t('recapsPages.yearly.nextYearAria')}
              disabled={year >= currentYear}
              onClick={() => setYear((y) => Math.min(currentYear, y + 1))}
              className="h-9 w-9"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => refreshMutation.mutate()}
              disabled={refreshMutation.isPending}
            >
              <ArrowsRotateRight
                className={`h-3.5 w-3.5 ${refreshMutation.isPending ? 'animate-spin' : ''}`}
              />
              {t('common.refresh')}
            </Button>
          </div>
        }
      />

      {isLoading || !report ? (
        <LoadingSkeleton className="h-96" />
      ) : (
        <WrappedStoryView key={`yearly-${year}`} report={report} />
      )}
    </div>
  );
}
