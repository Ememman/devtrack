'use client';

import { Bars, Magnifier } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { NotificationsDropdown } from '@/components/shared/notifications-dropdown';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { TrackingStatusIndicator } from '@/components/shared/tracking-status-indicator';
import { UserMenuDropdown } from '@/components/shared/user-menu-dropdown';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { devtrackService } from '@/services/devtrack.service';

interface AppHeaderProps {
  onOpenMobileMenu?: () => void;
  onOpenCommandPalette?: () => void;
}

export function AppHeader({
  onOpenMobileMenu,
  onOpenCommandPalette,
}: AppHeaderProps) {
  const { user } = useAuth();

  const { data: desktopStatus } = useQuery({
    queryKey: ['desktop', 'status'],
    queryFn: () => devtrackService.getDesktopStatus(),
    refetchInterval: 30_000,
    enabled: Boolean(user),
  });

  return (
    <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-primary/35 bg-card/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-2.5">
        {onOpenMobileMenu ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation"
          >
            <Bars className="h-4 w-4" />
          </Button>
        ) : null}
        <TrackingStatusIndicator
          status={desktopStatus?.status ?? 'companion_offline'}
        />
      </div>

      <div className="flex items-center gap-2">
        {onOpenCommandPalette ? (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-elevated/60 px-3 text-xs text-muted-foreground transition-all hover:border-primary/50 hover:bg-elevated hover:text-foreground md:flex"
          >
            <Magnifier className="h-3.5 w-3.5" />
            <span>Quick jump...</span>
            <kbd className="ml-2 rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">
              Ctrl K
            </kbd>
          </button>
        ) : null}
        <NotificationsDropdown />
        <ThemeToggle />
        <UserMenuDropdown />
      </div>
    </header>
  );
}
