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
      className="fixed inset-x-2.5 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden"
    >
      <div className="dt-nav-dock mx-auto flex max-w-md items-center justify-around gap-0.5 rounded-2xl p-1.5 backdrop-blur-xl">
        {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'dt-nav-item relative flex min-h-[48px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 text-[10px] font-semibold transition-all',
                active
                  ? 'dt-nav-pill-active text-[#A63206] dark:text-[#FF8D5A]'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate leading-tight">{t(labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
