'use client';

import type { WrappedReportRecord } from '@devtrack/shared-types';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BackButton, QuickNavPill } from '@/components/shared/back-button';
import { WrappedStoryView } from '@/components/shared/wrapped-story-view';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { devtrackService } from '@/services/devtrack.service';

export default function PublicWrappedSharePage() {
  const params = useParams<{ token: string }>();
  const token = typeof params?.token === 'string' ? params.token : '';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<{
    report: WrappedReportRecord;
    expiresAt: string;
    viewsCount: number;
    maskPrivateRepos: boolean;
  } | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Missing share token.');
      setLoading(false);
      return;
    }
    let cancelled = false;
    devtrackService
      .getPublicWrapped(token)
      .then((res) => {
        if (!cancelled) {
          setPayload(res);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'This shared Wrapped link is invalid, expired, or has been revoked.',
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <span className="text-lg font-bold tracking-tight text-foreground">
            DevTrack
          </span>
          <Badge variant="outline" className="text-[11px]">
            Public Read-Only Wrapped
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {payload ? (
            <>
              <span>{payload.viewsCount} views</span>
              <span>
                Expires {new Date(payload.expiresAt).toLocaleDateString()}
              </span>
            </>
          ) : null}
          <BackButton useHistory href="/wrapped/monthly" label="Back" />
          <QuickNavPill href="/dashboard" label="Open DevTrack" />
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton className="h-[460px]" />
      ) : error || !payload ? (
        <Card className="border-dashed">
          <CardContent className="space-y-3 p-10 text-center">
            <h1 className="text-lg font-semibold text-foreground">
              Wrapped Link Unavailable
            </h1>
            <p className="text-sm text-muted-foreground">{error}</p>
            <Link
              href="/login"
              className="inline-block text-xs font-medium text-primary hover:underline"
            >
              Sign in to DevTrack
            </Link>
          </CardContent>
        </Card>
      ) : (
        <WrappedStoryView report={payload.report} readOnly />
      )}
    </main>
  );
}
