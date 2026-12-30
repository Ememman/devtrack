'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/providers/i18n-provider';

export default function NotFound() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">
        {t('errors.notFound.kicker')}
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
        {t('errors.notFound.title')}
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        {t('errors.notFound.description')}
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">{t('errors.notFound.returnToDashboard')}</Link>
      </Button>
    </div>
  );
}
