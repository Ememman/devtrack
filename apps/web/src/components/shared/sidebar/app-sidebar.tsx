'use client';

import {
  BookOpen,
  Bug,
  ChartColumn,
  CodeCommitHorizontal,
  CodePullRequest,
  Cpu,
  Cup,
  Folder,
  FolderCode,
  Gear,
  House,
  Pulse,
  Sparkles,
  Star,
  Stopwatch,
  TargetDart,
  Xmark,
} from '@gravity-ui/icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type * as React from 'react';
import { BrandLogo } from '@/components/shared/brand-logo';
import { Button } from '@/components/ui/button';
import { NAVIGATION_GROUPS } from '@/constants/navigation';
import { cn } from '@/lib/utils';

type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;

const ICON_MAP: Record<string, IconComponent> = {
  LayoutDashboard: House,
  Activity: Pulse,
  Gauge: ChartColumn,
  FolderGit2: FolderCode,
  GitCommitHorizontal: CodeCommitHorizontal,
  GitPullRequest: CodePullRequest,
  CircleDot: Bug,
  Cpu,
  Kanban: Folder,
  BookOpen,
  Timer: Stopwatch,
  Target: TargetDart,
  Award: Star,
  Sparkles,
  Trophy: Cup,
  Settings: Gear,
};

interface AppSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AppSidebar({ mobileOpen = false, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();

  const navContent = (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-14 items-center justify-between border-b border-border px-4">
        <Link href="/dashboard" onClick={onCloseMobile}>
          <BrandLogo showSubtitle animated />
        </Link>
        {onCloseMobile ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <Xmark className="h-4 w-4" />
          </Button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAVIGATION_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = ICON_MAP[item.icon] ?? House;
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onCloseMobile}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                        isActive
                          ? 'bg-primary/14 text-primary shadow-2xs ring-1 ring-inset ring-primary/25'
                          : 'text-muted-foreground hover:bg-elevated hover:text-foreground',
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-primary' : 'text-muted-foreground',
                        )}
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3.5">
        <div className="rounded-lg border border-border bg-elevated/70 p-3 text-[11px] text-muted-foreground">
          <p className="font-semibold text-foreground">Obsidian Ember</p>
          <p className="mt-0.5">
            24/7 GitHub sync · Scheduled Windows tracker
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-border lg:block">
        {navContent}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[82vw] border-r border-border shadow-2xl">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
