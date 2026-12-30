'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useI18n } from '@/providers/i18n-provider';

export default function ProtectedRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  return (
    <div
      role="alert"
      className="flex min-h-[50vh] w-full items-center justify-center p-4"
    >
      <Card className="w-full max-w-md border-[color:var(--danger)]/40">
        <CardContent className="space-y-4 p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--danger)]/15 text-[color:var(--danger)]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-base font-semibold text-foreground">
              {t('errors.protected.title')}
            </h1>
            <p className="text-xs text-muted-foreground">
              {error.message || t('errors.protected.fallbackMessage')}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Button type="button" size="sm" onClick={() => reset()}>
              <RefreshCw className="h-3.5 w-3.5" />
              {t('errors.protected.tryAgain')}
            </Button>
            <Button type="button" size="sm" variant="outline" asChild>
              <Link href="/dashboard">{t('errors.protected.backToDashboard')}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
