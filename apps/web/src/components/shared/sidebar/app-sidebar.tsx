'use client';

import {
  ArrowsRotateRight,
  BookOpen,
  Bug,
  ChartColumn,
  ChevronLeft,
  ChevronUp,
  CodeCommitHorizontal,
  CodePullRequest,
  Compass,
  Cpu,
  Cup,
  Folder,
  FolderCode,
  Gear,
  House,
  LayoutCellsLarge,
  LogoGithub,
  Pulse,
  Star,
  Stopwatch,
  TargetDart,
  Xmark,
} from '@gravity-ui/icons';
import { Calendar, CalendarClock, ClipboardList, Code2, Flame, Inbox, Rocket, Sparkles, Wrench } from 'lucide-react';
import { useGitHubSync } from '@/hooks/use-github-sync';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ComponentType, type SVGProps } from 'react';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { Button } from '@/components/ui/button';
import { HoverTooltip } from '@/components/ui/hover-tooltip';
import { NAVIGATION_GROUPS } from '@/constants/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const ICON_MAP: Record<string, IconComponent> = {
  LayoutCellsLarge,
  LogoGithub,
  Compass,
  LayoutDashboard: House,
  Activity: Pulse,
  Gauge: ChartColumn,
  FolderGit2: FolderCode,
  Inbox,
  Rocket,
  GitCommitHorizontal: CodeCommitHorizontal,
  GitPullRequest: CodePullRequest,
  CircleDot: Bug,
  Cpu,
  Kanban: Folder,
  BookOpen,
  Timer: Stopwatch,
  CalendarClock,
  ClipboardList,
  Code2,
  Wrench,
  Target: TargetDart,
  Award: Star,
  Flame,
  Sparkles,
  Calendar,
  Trophy: Cup,
  Settings: Gear,
};

const SIDEBAR_COLLAPSED_KEY = 'devtrack_sidebar_collapsed';

interface AppSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AppSidebar({ mobileOpen = false, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { isSyncing, requestSync } = useGitHubSync();
  const [collapsed, setCollapsed] = useState(false);
  const [timeZone, setTimeZone] = useState<string>('UTC');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    today: true,
    code: true,
    time: true,
    journey: true,
    recaps: true,
  });

  useEffect(() => {
    const saved = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (saved === 'true') setCollapsed(true);
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) setTimeZone(detected);
    } catch {
      // Keep UTC fallback when Intl timezone lookup is unavailable
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  };

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isRouteActive = (href: string) =>
    pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`));

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed;

    return (
      <div className="relative flex h-full flex-col bg-card select-none">
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-border px-4',
            isCollapsed ? 'justify-center px-2' : 'justify-between',
          )}
        >
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="h-9 w-9 shrink-0">
              <DevTrackLogo variant="badge" animated />
            </div>
            <AnimatePresence initial={false}>
              {!isCollapsed ? (
                <motion.div
                  key="brand-text"
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-col whitespace-nowrap"
                >
                  <span className="text-[15px] font-bold tracking-tight text-foreground">
                    Dev<span className="text-primary">Track</span>
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    {t('nav.sidebar.developerSuite')}
                  </span>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </Link>

          {isMobileDrawer && onCloseMobile ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onCloseMobile}
              aria-label={t('chrome.sidebar.closeNavigation')}
            >
              <Xmark className="h-4 w-4" />
            </Button>
          ) : null}
        </div>

        {!isMobileDrawer ? (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={isCollapsed ? t('nav.sidebar.expand') : t('nav.sidebar.collapse')}
            title={isCollapsed ? t('nav.sidebar.expand') : t('nav.sidebar.collapse')}
            className="absolute top-4.5 -right-3.5 z-40 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-lg transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            <motion.span
              animate={{ rotate: isCollapsed ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="flex items-center justify-center"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </motion.span>
          </button>
        ) : null}

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          {NAVIGATION_GROUPS.map((group) => {
            const GroupIcon = ICON_MAP[group.icon] ?? LayoutCellsLarge;
            const hasActiveChild = group.items.some((item) => isRouteActive(item.href));
            const isOpen = openGroups[group.id] ?? true;

            if (isCollapsed) {
              return (
                <div key={group.id} className="space-y-1 border-b border-border/50 pb-3 last:border-b-0">
                  {group.items.map((item) => {
                    const Icon = ICON_MAP[item.icon] ?? House;
                    const active = isRouteActive(item.href);
                    return (
                      <HoverTooltip key={item.href} label={t(item.labelKey)} side="right" className="w-full">
                        <Link
                          href={item.href}
                          className={cn(
                            'relative flex h-10 w-full items-center justify-center rounded-xl transition-colors',
                            active
                              ? 'text-primary-foreground'
                              : 'text-muted-foreground hover:bg-elevated hover:text-foreground',
                          )}
                        >
                          {active ? (
                            <motion.span
                              layoutId="sidebar-collapsed-pill"
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                              className="absolute inset-0 rounded-xl bg-primary shadow-[0_6px_20px_-4px_rgba(255,113,51,0.55)]"
                            />
                          ) : null}
                          <Icon className="relative z-10 h-4 w-4" />
                        </Link>
                      </HoverTooltip>
                    );
                  })}
                </div>
              );
            }

            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="group flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-elevated/60"
                >
                  <span className="flex items-center gap-2.5">
                    <GroupIcon
                      className={cn(
                        'h-4 w-4 transition-colors',
                        hasActiveChild
                          ? 'text-primary'
                          : 'text-muted-foreground group-hover:text-foreground',
                      )}
                    />
                    <span
                      className={cn(
                        'text-[11px] font-semibold uppercase tracking-[0.09em] transition-colors',
                        hasActiveChild
                          ? 'text-foreground'
                          : 'text-muted-foreground group-hover:text-foreground',
                      )}
                    >
                      {t(group.titleKey)}
                    </span>
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 0 : 180 }}
                    transition={{ duration: 0.2, ease: 'easeInOut' }}
                    className="text-muted-foreground"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      key={`${group.id}-items`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <ul className="relative mt-1.5 ml-4 space-y-1 border-l border-border/80 pl-3.5">
                        {group.items.map((item) => {
                          const Icon = ICON_MAP[item.icon] ?? House;
                          const active = isRouteActive(item.href);

                          return (
                            <li key={item.href} className="relative">
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'pointer-events-none absolute top-1/2 -left-3.5 h-px w-3 -translate-y-1/2 transition-colors',
                                  active ? 'bg-primary' : 'bg-border/80',
                                )}
                              />

                              <Link
                                href={item.href}
                                onClick={onCloseMobile}
                                className={cn(
                                  'group/item relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors',
                                  active
                                    ? 'text-primary-foreground'
                                    : 'text-muted-foreground hover:bg-elevated/80 hover:text-foreground',
                                )}
                              >
                                {active ? (
                                  <motion.span
                                    layoutId="sidebar-active-pill"
                                    transition={{
                                      type: 'spring',
                                      stiffness: 380,
                                      damping: 30,
                                    }}
                                    className="absolute inset-0 rounded-xl bg-primary shadow-[0_8px_22px_-4px_rgba(255,113,51,0.52)]"
                                  />
                                ) : null}

                                <Icon
                                  className={cn(
                                    'relative z-10 h-4 w-4 shrink-0 transition-transform duration-150 group-hover/item:scale-105',
                                    active
                                      ? 'text-primary-foreground'
                                      : 'text-muted-foreground group-hover/item:text-foreground',
                                  )}
                                />
                                <span className="relative z-10 truncate">
                                  {t(item.labelKey)}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        <div className="mt-auto shrink-0 border-t border-border p-3">
          {isCollapsed ? (
            <div className="flex flex-col items-center gap-2">
              <Link
                href="/focus-sessions"
                title={t('chrome.sidebar.startFocusSession')}
                className="dt-btn dt-btn-primary flex h-9 w-9 items-center justify-center rounded-xl"
              >
                <Stopwatch className="h-4 w-4" />
              </Link>
              <button
                type="button"
                title={isSyncing ? t('chrome.sidebar.syncingInProgress') : t('chrome.sidebar.syncGithubNow')}
                onClick={requestSync}
                aria-disabled={isSyncing}
                className={cn(
                  'dt-btn dt-btn-surface flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl',
                  isSyncing && 'cursor-not-allowed opacity-60',
                )}
              >
                <ArrowsRotateRight
                  className={cn('h-4 w-4', isSyncing && 'animate-spin')}
                />
              </button>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-border bg-elevated/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-foreground">
                  {t('nav.sidebar.quickActions')}
                </span>
                <span
                  title={timeZone}
                  className="max-w-[110px] truncate font-mono text-[10px] text-muted-foreground"
                >
                  {timeZone}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Link
                  href="/focus-sessions"
                  onClick={onCloseMobile}
                  className="dt-btn dt-btn-primary flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <Stopwatch className="h-3.5 w-3.5" />
                  {t('nav.sidebar.focus')}
                </Link>
                <button
                  type="button"
                  onClick={requestSync}
                  aria-disabled={isSyncing}
                  title={isSyncing ? t('nav.sidebar.syncing') : t('nav.sidebar.syncGh')}
                  className={cn(
                    'dt-btn dt-btn-surface flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium',
                    isSyncing && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <ArrowsRotateRight
                    className={cn(
                      'h-3.5 w-3.5 text-primary',
                      isSyncing && 'animate-spin',
                    )}
                  />
                  {isSyncing ? t('nav.sidebar.syncing') : t('nav.sidebar.syncGh')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 74 : 264 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className="relative z-30 hidden h-dvh shrink-0 border-r border-border lg:block"
      >
        {renderSidebarBody(false)}
      </motion.aside>

      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-60 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className="relative z-10 h-dvh w-72 max-w-[85vw] border-r border-border pb-[env(safe-area-inset-bottom)] shadow-2xl"
            >
              {renderSidebarBody(true)}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
