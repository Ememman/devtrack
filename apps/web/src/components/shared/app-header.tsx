'use client';

import { Bars, Magnifier } from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { NotificationsDropdown } from '@/components/shared/notifications-dropdown';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { TrackingStatusIndicator } from '@/components/shared/tracking-status-indicator';
import { UserMenuDropdown } from '@/components/shared/user-menu-dropdown';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/providers/i18n-provider';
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
  const { t } = useI18n();

  const { data: desktopStatus } = useQuery({
    queryKey: ['desktop', 'status'],
    queryFn: () => devtrackService.getDesktopStatus(),
    refetchInterval: 30_000,
    enabled: Boolean(user),
  });

  return (
    <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-card/85 px-3 backdrop-blur-xl sm:gap-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
        {onOpenMobileMenu ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 lg:hidden"
            onClick={onOpenMobileMenu}
            aria-label={t('header.openNavigation')}
          >
            <Bars className="h-4 w-4" />
          </Button>
        ) : null}
        <div className="min-w-0 truncate">
          <TrackingStatusIndicator
            status={desktopStatus?.status ?? 'companion_offline'}
            lastHeartbeatAt={desktopStatus?.lastHeartbeatAt}
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {onOpenCommandPalette ? (
          <>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label={t('header.quickJump')}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-elevated/60 text-muted-foreground transition-all hover:border-primary/50 hover:bg-elevated hover:text-foreground md:hidden"
            >
              <Magnifier className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="hidden h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-elevated/60 px-3 text-xs text-muted-foreground transition-all hover:border-primary/50 hover:bg-elevated hover:text-foreground md:flex"
            >
              <Magnifier className="h-3.5 w-3.5" />
              <span>{t('header.quickJump')}</span>
              <kbd className="ml-2 rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </button>
          </>
        ) : null}
        <NotificationsDropdown />
        <LanguageSwitcher />
        <ThemeToggle />
        <UserMenuDropdown />
      </div>
    </header>
  );
}
