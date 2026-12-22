'use client';

import { Activity, BarChart3, LayoutDashboard, Settings, Timer } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

const NAV_ITEMS = [
  { href: '/dashboard', labelKey: 'nav.mobile.home', icon: LayoutDashboard },
  { href: '/activity', labelKey: 'nav.mobile.activity', icon: Activity },
  { href: '/focus-sessions', labelKey: 'nav.mobile.focus', icon: Timer },
  { href: '/productivity', labelKey: 'nav.mobile.stats', icon: BarChart3 },
  { href: '/settings', labelKey: 'nav.mobile.settings', icon: Settings },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-border bg-card/95 px-1 py-1 backdrop-blur-md md:hidden"
    >
      {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium transition-colors',
              active
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{t(labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
