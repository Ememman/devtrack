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
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function MonthlyWrappedPage() {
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
      toast.success('Monthly Wrapped refreshed', `Updated ${MONTHS[month - 1]} ${year} story.`);
    },
    onError: () => {
      toast.error('Refresh failed', 'Could not regenerate Monthly Wrapped.');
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
        kicker="Wrapped"
        title="Monthly Wrapped"
        description="Monthly GitHub & productivity recap."
        backLink={{ href: '/dashboard', label: 'Back to Dashboard' }}
        quickLinks={[
          { href: '/wrapped/yearly', label: 'Yearly Wrapped' },
          { href: '/productivity', label: 'Productivity' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Previous month"
              onClick={() => stepMonth(-1)}
              className="h-9 w-9"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <AnimatedSelect
              size="sm"
              value={String(month)}
              onChange={(val) => setMonth(Number(val))}
              options={MONTHS.map((label, idx) => ({ value: String(idx + 1), label }))}
              className="w-36"
              ariaLabel="Select month"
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
              ariaLabel="Select year"
            />
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Next month"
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
              Refresh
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
