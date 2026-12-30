'use client';

import { LogoGithub } from '@gravity-ui/icons';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { waitForApiReady } from '@/lib/api-client';
import { useI18n } from '@/providers/i18n-provider';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function OAuthButtons() {
  const { t } = useI18n();
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'github' | null>(
    null,
  );

  const handleOAuth = async (provider: 'google' | 'github') => {
    setLoadingProvider(provider);
    await waitForApiReady();
    window.location.href = `${API_BASE_URL}/auth/${provider}`;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.985 }}>
          <Button
            type="button"
            variant="surface"
            disabled={loadingProvider !== null}
            className="h-11 w-full rounded-xl font-medium backdrop-blur-md"
            onClick={() => void handleOAuth('google')}
          >
            {loadingProvider === 'google' ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : (
              <GoogleIcon className="h-4 w-4" />
            )}
            {loadingProvider === 'google' ? t('authExtra.redirecting') : 'Google'}
          </Button>
        </motion.div>

        <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.985 }}>
          <Button
            type="button"
            variant="surface"
            disabled={loadingProvider !== null}
            className="h-11 w-full rounded-xl font-medium backdrop-blur-md"
            onClick={() => void handleOAuth('github')}
          >
            {loadingProvider === 'github' ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : (
              <LogoGithub className="h-4 w-4" />
            )}
            {loadingProvider === 'github' ? t('authExtra.redirecting') : 'GitHub'}
          </Button>
        </motion.div>
      </div>

      <div className="relative flex items-center py-0.5">
        <div className="grow border-t border-border/80" />
        <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {t('authExtra.orContinueWithEmail')}
        </span>
        <div className="grow border-t border-border/80" />
      </div>
    </div>
  );
}
