'use client';

import { useI18n } from '@/providers/i18n-provider';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale, t } = useI18n();

  return (
    <html lang={locale}>
      <body className="flex min-h-screen items-center justify-center bg-background p-6 font-sans text-foreground">
        <div
          role="alert"
          className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6 text-center shadow-lg"
        >
          <h1 className="text-lg font-semibold">{t('errors.global.title')}</h1>
          <p className="text-xs text-muted-foreground">
            {error.message || t('errors.global.fallbackMessage')}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            {t('errors.global.reloadButton')}
          </button>
        </div>
      </body>
    </html>
  );
}
