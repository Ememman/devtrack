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

export default function YearlyWrappedPage() {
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
      toast.success('Yearly Wrapped refreshed', `Updated ${year} developer story.`);
    },
    onError: () => {
      toast.error('Refresh failed', 'Could not regenerate Yearly Wrapped.');
    },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker="Wrapped"
        title="Yearly Wrapped"
        description="Annual engineering recap & highlights."
        backLink={{ href: '/wrapped/monthly', label: 'Monthly Wrapped' }}
        quickLinks={[
          { href: '/dashboard', label: 'Dashboard' },
          { href: '/achievements', label: 'Achievements' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Previous year"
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
              ariaLabel="Select year"
            />
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Next year"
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
              Refresh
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
