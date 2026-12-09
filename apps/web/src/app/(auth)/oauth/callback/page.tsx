'use client';

import type { AuthResponse } from '@devtrack/shared-types';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { useAuth } from '@/hooks/use-auth';
import { apiRequest } from '@/lib/api-client';
import { authStorage } from '@/store/auth-storage';

function OAuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const exchangedRef = useRef(false);

  useEffect(() => {
    if (exchangedRef.current) return;
    exchangedRef.current = true;

    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error || !code) {
      router.replace(
        `/login?error=${encodeURIComponent(error ?? 'OAuth authentication failed')}`,
      );
      return;
    }

    void apiRequest<AuthResponse>('/auth/oauth/exchange', {
      method: 'POST',
      body: { code },
      skipAuth: true,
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
          `/login?error=${encodeURIComponent('OAuth sign-in expired. Please try again.')}`,
        );
      });
  }, [searchParams, refreshUser, router]);

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <LoadingSpinner label="Completing secure sign-in..." />
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center gap-3 py-16">
          <LoadingSpinner label="Completing secure sign-in..." />
        </div>
      }
    >
      <OAuthCallbackInner />
    </Suspense>
  );
}
