'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-background p-6 font-sans text-foreground">
        <div
          role="alert"
          className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6 text-center shadow-lg"
        >
          <h1 className="text-lg font-semibold">DevTrack encountered an error</h1>
          <p className="text-xs text-muted-foreground">
            {error.message || 'An unexpected application error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
