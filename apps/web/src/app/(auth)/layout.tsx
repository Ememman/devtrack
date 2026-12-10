'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { BrandLogo } from '@/components/shared/brand-logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { useAuth } from '@/hooks/use-auth';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export default function AuthLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  // Silently pre-warm the Render API as soon as the user lands on Login/Register
  useEffect(() => {
    void fetch(`${API_BASE_URL}/health/ping`, { mode: 'cors' }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground transition-colors duration-200">
      {/* Subtle Obsidian Ember ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-36 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute -bottom-40 right-[-10%] h-[340px] w-[480px] rounded-full bg-primary/5 blur-[110px]" />
      </div>

      {/* z-40 keeps ThemeToggle dropdown cleanly above <main> */}
      <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-border/60 bg-background/80 px-4 backdrop-blur-md transition-colors duration-200 sm:px-6">
        <BrandLogo showSubtitle />
        <ThemeToggle />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-3 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
