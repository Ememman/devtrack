'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import { WebVitalsReporter } from '@/components/shared/web-vitals-reporter';
import { createQueryClient } from '@/query-client';
import { AuthProvider } from './auth-provider';
import { FocusTimerProvider } from './focus-timer-provider';
import { ThemeProvider } from './theme-provider';
import { ToastProvider } from './toast-provider';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <FocusTimerProvider>
                <WebVitalsReporter />
                {children}
              </FocusTimerProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
