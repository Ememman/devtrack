'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import { ButtonHoverTracker } from '@/components/shared/button-hover-tracker';
import { WebVitalsReporter } from '@/components/shared/web-vitals-reporter';
import { createQueryClient } from '@/query-client';
import { AuthProvider } from './auth-provider';
import { FocusTimerProvider } from './focus-timer-provider';
import { I18nProvider } from './i18n-provider';
import { ThemeProvider } from './theme-provider';
import { ToastProvider } from './toast-provider';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <ThemeProvider>
            <ToastProvider>
              <AuthProvider>
                <FocusTimerProvider>
                  <ButtonHoverTracker />
                  <WebVitalsReporter />
                  {children}
                </FocusTimerProvider>
              </AuthProvider>
            </ToastProvider>
          </ThemeProvider>
        </I18nProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
