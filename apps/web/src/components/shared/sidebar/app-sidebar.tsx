'use client';

import {
  Activity,
  Award,
  BookOpen,
  CircleDot,
  Cpu,
  FolderGit2,
  Gauge,
  GitCommitHorizontal,
  GitPullRequest,
  Kanban,
  LayoutDashboard,
  Settings,
  Sparkles,
  Target,
  Timer,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogo } from '@/components/shared/brand-logo';
import { NAVIGATION_GROUPS } from '@/constants/navigation';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Activity,
  Gauge,
  FolderGit2,
  GitCommitHorizontal,
  GitPullRequest,
  CircleDot,
  Cpu,
  Kanban,
  BookOpen,
  Timer,
  Target,
  Award,
  Sparkles,
  Trophy,
  Settings,
};

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 border-r border-border/70 bg-card/40 lg:flex lg:flex-col">
      <div className="flex h-14 items-center border-b border-border/70 px-5">
        <Link href="/dashboard">
          <BrandLogo showSubtitle />
        </Link>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAVIGATION_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;
                const isActive = pathname === item.href;

                if (!item.available) {
                  return (
                    <li key={item.href}>
                      <span
                        className="flex cursor-not-allowed items-center justify-between rounded-lg px-2.5 py-2 text-xs text-muted-foreground/55"
                        title={`Planned for Phase ${item.phase}`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4" />
                          {item.label}
                        </span>
                        <span className="rounded bg-muted/60 px-1.5 py-0.5 text-[10px]">
                          P{item.phase}
                        </span>
                      </span>
                    </li>
                  );
                }

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                        isActive
                          ? 'bg-primary/12 text-foreground'
                          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                      )}
                    >
                      <Icon className="h-4 w-4 text-sky-400" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border/70 p-4">
        <div className="rounded-lg border border-border/60 bg-background/60 p-3 text-[11px] text-muted-foreground">
          <p className="font-medium text-foreground">Phase 1 Foundation</p>
          <p className="mt-0.5">
            Auth, API link, and core dashboard shell active.
          </p>
        </div>
      </div>
    </aside>
  );
}
