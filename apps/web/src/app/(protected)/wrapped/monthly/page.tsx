'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowsRotateRight } from '@gravity-ui/icons';
import { useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { WrappedStoryView } from '@/components/shared/wrapped-story-view';
import { Button } from '@/components/ui/button';
import { devtrackService } from '@/services/devtrack.service';

export default function MonthlyWrappedPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getUTCFullYear());
  const [month, setMonth] = useState(now.getUTCMonth() + 1);

  const { data: report, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['wrapped', 'monthly', year, month],
    queryFn: () => devtrackService.getMonthlyWrapped(year, month, false),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Monthly Wrapped"
        description="Interactive Spotify Wrapped-style monthly snapshot combining GitHub contributions, desktop productivity, and learning milestones."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Month {m}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
            >
              {[now.getUTCFullYear(), now.getUTCFullYear() - 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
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
