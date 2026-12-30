'use client';

import { motion, MotionConfig } from 'framer-motion';
import { Activity, BookOpen, Settings, Timer } from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppHeader } from '@/components/shared/app-header';
import { MobileBottomNav } from '@/components/shared/mobile-bottom-nav';
import { AppSidebar } from '@/components/shared/sidebar/app-sidebar';
import { SystemStatusBanner } from '@/components/shared/system-status-banner';
import { AuthGuard } from '@/guards/auth-guard';

const CommandPalette = dynamic(
  () => import('@/components/shared/command-palette').then((m) => m.CommandPalette),
  { ssr: false },
);
const KeyboardShortcutsModal = dynamic(
  () =>
    import('@/components/shared/keyboard-shortcuts-modal').then(
      (m) => m.KeyboardShortcutsModal,
    ),
  { ssr: false },
);
const FloatingFocusOverlay = dynamic(
  () =>
    import('@/components/shared/floating-focus-overlay').then(
      (m) => m.FloatingFocusOverlay,
    ),
  { ssr: false },
);
const GooeyPlusReveal = dynamic(
  () => import('@/components/ui/craft-transitions').then((m) => m.GooeyPlusReveal),
  { ssr: false },
);

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const quickActions = useMemo(
    () => [
      {
        id: 'focus',
        label: 'Focus Session',
        icon: <Timer className="h-3.5 w-3.5" />,
        onClick: () => router.push('/focus-sessions'),
      },
      {
        id: 'journal',
        label: 'Dev Journal',
        icon: <BookOpen className="h-3.5 w-3.5" />,
        onClick: () => router.push('/journal'),
      },
      {
        id: 'activity',
        label: 'Activity Log',
        icon: <Activity className="h-3.5 w-3.5" />,
        onClick: () => router.push('/activity'),
      },
      {
        id: 'settings',
        label: 'Settings',
        icon: <Settings className="h-3.5 w-3.5" />,
        onClick: () => router.push('/settings'),
      },
    ],
    [router],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AuthGuard>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground"
        >
          Skip to main content
        </a>

        <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
          <AppSidebar
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
            <AppHeader
              onOpenMobileMenu={() => setMobileOpen(true)}
              onOpenCommandPalette={() => setCommandOpen(true)}
            />
            <SystemStatusBanner />
            <main
              id="main-content"
              className="relative flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain px-3 py-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:p-6 md:pb-6"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none fixed top-0 right-0 z-0 h-[360px] w-[520px] rounded-full bg-primary/[0.045] blur-[120px]"
              />
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10"
              >
                {children}
              </motion.div>
            </main>
          </div>
          <CommandPalette
            open={commandOpen}
            onClose={() => setCommandOpen(false)}
          />
          <KeyboardShortcutsModal />
          <GooeyPlusReveal
            actions={quickActions}
            className="right-3.5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:right-5 md:bottom-6"
          />
          <MobileBottomNav />
          <FloatingFocusOverlay />
        </div>
      </AuthGuard>
    </MotionConfig>
  );
}
