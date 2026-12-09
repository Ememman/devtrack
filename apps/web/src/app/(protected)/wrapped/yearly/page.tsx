'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowsRotateRight } from '@gravity-ui/icons';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { WrappedStoryView } from '@/components/shared/wrapped-story-view';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Button } from '@/components/ui/button';
import { devtrackService } from '@/services/devtrack.service';

export default function YearlyWrappedPage() {
  const currentYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(currentYear);

  const { data: report, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['wrapped', 'yearly', year],
    queryFn: () => devtrackService.getYearlyWrapped(year, false),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Yearly Wrapped"
        description="Your annual developer journey story — GitHub highlights, desktop productivity, developer identity, and privacy-safe shareable snapshot."
        actions={
          <div className="flex items-center gap-2">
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
              size="sm"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <ArrowsRotateRight className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        }
      />

      {isLoading || !report ? (
        <LoadingSkeleton className="h-96" />
      ) : (
        <WrappedStoryView report={report} />
      )}
    </div>
  );
}
