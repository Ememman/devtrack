'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { useAuth } from '@/hooks/use-auth';
import { authStorage } from '@/store/auth-storage';

function OAuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const accessToken = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');
    const expiresIn = searchParams.get('expiresIn') ?? '15m';
    const error = searchParams.get('error');

    if (error || !accessToken || !refreshToken) {
      router.replace(
        `/login?error=${encodeURIComponent(error ?? 'OAuth authentication failed')}`,
      );
      return;
    }

    authStorage.setTokens({ accessToken, refreshToken, expiresIn });
    void refreshUser().then(() => {
      router.replace('/dashboard');
    });
  }, [searchParams, refreshUser, router]);

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <LoadingSpinner label="Completing sign-in..." />
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center gap-3 py-16">
          <LoadingSpinner label="Completing sign-in..." />
        </div>
      }
    >
      <OAuthCallbackInner />
    </Suspense>
  );
}
