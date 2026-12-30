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

const MONTH_KEYS = [
  'recapsPages.monthly.month1',
  'recapsPages.monthly.month2',
  'recapsPages.monthly.month3',
  'recapsPages.monthly.month4',
  'recapsPages.monthly.month5',
  'recapsPages.monthly.month6',
  'recapsPages.monthly.month7',
  'recapsPages.monthly.month8',
  'recapsPages.monthly.month9',
  'recapsPages.monthly.month10',
  'recapsPages.monthly.month11',
  'recapsPages.monthly.month12',
] as const;

export default function MonthlyWrappedPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const toast = useToast();
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(now.getUTCMonth() + 1);

  const { data: report, isLoading } = useQuery({
    queryKey: ['wrapped', 'monthly', year, month],
    queryFn: () => devtrackService.getMonthlyWrapped(year, month, false),
  });

  const refreshMutation = useMutation({
    mutationFn: () => devtrackService.getMonthlyWrapped(year, month, true),
    onSuccess: (fresh) => {
      queryClient.setQueryData(['wrapped', 'monthly', year, month], fresh);
      toast.success(
        t('recapsPages.monthly.toastRefreshedTitle'),
        t('recapsPages.monthly.toastRefreshedDesc', {
          month: t(MONTH_KEYS[month - 1]),
          year,
        }),
      );
    },
    onError: () => {
      toast.error(
        t('recapsPages.monthly.toastRefreshFailedTitle'),
        t('recapsPages.monthly.toastRefreshFailedDesc'),
      );
    },
  });

  const stepMonth = (delta: -1 | 1) => {
    const next = month + delta;
    if (next < 1) {
      setMonth(12);
      setYear((y) => Math.max(currentYear - 2, y - 1));
    } else if (next > 12) {
      setMonth(1);
      setYear((y) => Math.min(currentYear, y + 1));
    } else {
      setMonth(next);
    }
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.monthlyWrapped.kicker')}
        title={t('pages.monthlyWrapped.title')}
        description={t('pages.monthlyWrapped.description')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={t('recapsPages.monthly.prevMonthAria')}
              onClick={() => stepMonth(-1)}
              className="h-9 w-9"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <AnimatedSelect
              size="sm"
              value={String(month)}
              onChange={(val) => setMonth(Number(val))}
              options={MONTH_KEYS.map((key, idx) => ({ value: String(idx + 1), label: t(key) }))}
              className="w-36"
              ariaLabel={t('recapsPages.monthly.selectMonthAria')}
            />
            <AnimatedSelect
              size="sm"
              value={String(year)}
              onChange={(val) => setYear(Number(val))}
              options={[currentYear, currentYear - 1, currentYear - 2].map((y) => ({
                value: String(y),
                label: String(y),
              }))}
              className="w-24"
              ariaLabel={t('recapsPages.monthly.selectYearAria')}
            />
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={t('recapsPages.monthly.nextMonthAria')}
              onClick={() => stepMonth(1)}
              disabled={year === currentYear && month >= now.getUTCMonth() + 1}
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
        <WrappedStoryView key={`${year}-${month}`} report={report} />
      )}
    </div>
  );
}
