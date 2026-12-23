export interface NavItem {
  label: string;
  labelKey: string;
  href: string;
  icon: string;
  phase: number;
  available: boolean;
}

export interface NavGroup {
  id: string;
  title: string;
  titleKey: string;
  icon: string;
  items: NavItem[];
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    title: 'Overview',
    titleKey: 'nav.groups.overview',
    icon: 'LayoutCellsLarge',
    items: [
      { label: 'Dashboard', labelKey: 'nav.items.dashboard', href: '/dashboard', icon: 'LayoutDashboard', phase: 1, available: true },
      { label: 'Activity', labelKey: 'nav.items.activity', href: '/activity', icon: 'Activity', phase: 3, available: true },
      { label: 'Productivity', labelKey: 'nav.items.productivity', href: '/productivity', icon: 'Gauge', phase: 6, available: true },
    ],
  },
  {
    id: 'github',
    title: 'GitHub',
    titleKey: 'nav.groups.github',
    icon: 'LogoGithub',
    items: [
      { label: 'Attention Inbox', labelKey: 'nav.items.inbox', href: '/inbox', icon: 'Inbox', phase: 7, available: true },
      { label: 'CI & Deployments', labelKey: 'nav.items.ciMetrics', href: '/ci-metrics', icon: 'Rocket', phase: 7, available: true },
      { label: 'Repositories', labelKey: 'nav.items.repositories', href: '/repositories', icon: 'FolderGit2', phase: 3, available: true },
      { label: 'Commits', labelKey: 'nav.items.commits', href: '/commits', icon: 'GitCommitHorizontal', phase: 3, available: true },
      { label: 'Pull Requests', labelKey: 'nav.items.pullRequests', href: '/pull-requests', icon: 'GitPullRequest', phase: 3, available: true },
      { label: 'Issues', labelKey: 'nav.items.issues', href: '/issues', icon: 'CircleDot', phase: 3, available: true },
      { label: 'Technologies', labelKey: 'nav.items.technologies', href: '/technologies', icon: 'Cpu', phase: 3, available: true },
    ],
  },
  {
    id: 'journey',
    title: 'Developer Journey',
    titleKey: 'nav.groups.journey',
    icon: 'Compass',
    items: [
      { label: 'Projects', labelKey: 'nav.items.projects', href: '/projects', icon: 'Kanban', phase: 7, available: true },
      { label: 'Developer Journal', labelKey: 'nav.items.journal', href: '/journal', icon: 'BookOpen', phase: 7, available: true },
      { label: 'Focus Sessions', labelKey: 'nav.items.focusSessions', href: '/focus-sessions', icon: 'Timer', phase: 6, available: true },
      { label: 'Calendar', labelKey: 'nav.items.calendar', href: '/calendar', icon: 'CalendarClock', phase: 7, available: true },
      { label: 'Standup & Digest', labelKey: 'nav.items.standup', href: '/standup', icon: 'ClipboardList', phase: 8, available: true },
      { label: 'Goals', labelKey: 'nav.items.goals', href: '/goals', icon: 'Target', phase: 7, available: true },
      { label: 'Achievements', labelKey: 'nav.items.achievements', href: '/achievements', icon: 'Award', phase: 7, available: true },
    ],
  },
  {
    id: 'devtools',
    title: 'Dev Tools',
    titleKey: 'nav.groups.devtools',
    icon: 'Wrench',
    items: [
      { label: 'Snippets Vault', labelKey: 'nav.items.snippets', href: '/snippets', icon: 'Code2', phase: 8, available: true },
      { label: 'Dev Toolbox', labelKey: 'nav.items.toolbox', href: '/toolbox', icon: 'Wrench', phase: 8, available: true },
    ],
  },
  {
    id: 'wrapped',
    title: 'Wrapped & System',
    titleKey: 'nav.groups.wrapped',
    icon: 'Flame',
    items: [
      { label: 'Weekly Recap', labelKey: 'nav.items.weeklyRecap', href: '/wrapped/weekly', icon: 'Flame', phase: 7, available: true },
      { label: 'AI Summaries', labelKey: 'nav.items.aiSummaries', href: '/ai-summaries', icon: 'Sparkles', phase: 7, available: true },
      { label: 'Monthly Wrapped', labelKey: 'nav.items.monthlyWrapped', href: '/wrapped/monthly', icon: 'Calendar', phase: 8, available: true },
      { label: 'Yearly Wrapped', labelKey: 'nav.items.yearlyWrapped', href: '/wrapped/yearly', icon: 'Trophy', phase: 9, available: true },
      { label: 'Settings', labelKey: 'nav.items.settings', href: '/settings', icon: 'Settings', phase: 2, available: true },
    ],
  },
];
