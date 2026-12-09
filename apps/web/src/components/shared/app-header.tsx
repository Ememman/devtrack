'use client';

import { useQuery } from '@tanstack/react-query';
import { LogOut, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { TrackingStatusIndicator } from '@/components/shared/tracking-status-indicator';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { devtrackService } from '@/services/devtrack.service';

export function AppHeader() {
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
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border/70 bg-background/85 px-6 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <TrackingStatusIndicator
          status={desktopStatus?.status ?? 'companion_offline'}
        />
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        {user ? (
          <div className="flex items-center gap-3 pl-2">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium leading-none text-foreground">
                {user.name}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                @{user.username}
              </p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
              <User className="h-4 w-4" />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
