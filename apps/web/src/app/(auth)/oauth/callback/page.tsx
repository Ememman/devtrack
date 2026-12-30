'use client';

import type { AuthResponse } from '@devtrack/shared-types';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { useAuth } from '@/hooks/use-auth';
import { apiRequest } from '@/lib/api-client';
import { useI18n } from '@/providers/i18n-provider';
import { authStorage } from '@/store/auth-storage';

function OAuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const { t } = useI18n();
  const exchangedRef = useRef(false);

  useEffect(() => {
    if (exchangedRef.current) return;
    exchangedRef.current = true;

    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error || !code) {
      router.replace(
        `/login?error=${encodeURIComponent(error ?? t('authExtra.oauthFailed'))}`,
      );
      return;
    }

    void apiRequest<AuthResponse>('/auth/oauth/exchange', {
      method: 'POST',
      body: { code },
      skipAuth: true,
      waitForWake: true,
    })
      .then((auth) => {
        authStorage.setTokens(auth.tokens);
        return refreshUser();
      })
      .then(() => {
        router.replace('/dashboard');
      })
      .catch(() => {
        router.replace(
          `/login?error=${encodeURIComponent(t('authExtra.oauthExpired'))}`,
        );
      });
  }, [searchParams, refreshUser, router, t]);

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <LoadingSpinner label={t('authExtra.completingSignIn')} />
    </div>
  );
}

export default function OAuthCallbackPage() {
  const { t } = useI18n();

  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center gap-3 py-16">
          <LoadingSpinner label={t('authExtra.completingSignIn')} />
        </div>
      }
    >
      <OAuthCallbackInner />
    </Suspense>
  );
}
