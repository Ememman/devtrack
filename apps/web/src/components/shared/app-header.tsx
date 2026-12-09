'use client';

import { ArrowRightFromSquare, Bars, Person } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { TrackingStatusIndicator } from '@/components/shared/tracking-status-indicator';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { devtrackService } from '@/services/devtrack.service';

interface AppHeaderProps {
  onOpenMobileMenu?: () => void;
}

export function AppHeader({ onOpenMobileMenu }: AppHeaderProps) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const { data: desktopStatus } = useQuery({
    queryKey: ['desktop', 'status'],
    queryFn: () => devtrackService.getDesktopStatus(),
    refetchInterval: 30_000,
    enabled: Boolean(user),
  });

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-card/85 px-4 backdrop-blur-md sm:px-6">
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
        <ThemeToggle />
        {user ? (
          <div className="flex items-center gap-3 border-l border-border pl-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium leading-none text-foreground">
                {user.name}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                @{user.username}
              </p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-elevated text-muted-foreground">
              <Person className="h-4 w-4" />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <ArrowRightFromSquare className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
