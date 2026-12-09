export interface NavItem {
  label: string;
  href: string;
  icon: string;
  phase: number;
  available: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard', phase: 1, available: true },
      { label: 'Activity', href: '/activity', icon: 'Activity', phase: 3, available: true },
      { label: 'Productivity', href: '/productivity', icon: 'Gauge', phase: 6, available: true },
    ],
  },
  {
    title: 'GitHub',
    items: [
      { label: 'Repositories', href: '/repositories', icon: 'FolderGit2', phase: 3, available: true },
      { label: 'Commits', href: '/commits', icon: 'GitCommitHorizontal', phase: 3, available: true },
      { label: 'Pull Requests', href: '/pull-requests', icon: 'GitPullRequest', phase: 3, available: true },
      { label: 'Issues', href: '/issues', icon: 'CircleDot', phase: 3, available: true },
      { label: 'Technologies', href: '/technologies', icon: 'Cpu', phase: 3, available: true },
    ],
  },
  {
    title: 'Developer Journey',
    items: [
      { label: 'Projects', href: '/projects', icon: 'Kanban', phase: 7, available: true },
      { label: 'Developer Journal', href: '/journal', icon: 'BookOpen', phase: 7, available: true },
      { label: 'Focus Sessions', href: '/focus-sessions', icon: 'Timer', phase: 6, available: true },
      { label: 'Goals', href: '/goals', icon: 'Target', phase: 7, available: true },
      { label: 'Achievements', href: '/achievements', icon: 'Award', phase: 7, available: true },
    ],
  },
  {
    title: 'Wrapped & System',
    items: [
      { label: 'Monthly Wrapped', href: '/wrapped/monthly', icon: 'Sparkles', phase: 8, available: true },
      { label: 'Yearly Wrapped', href: '/wrapped/yearly', icon: 'Trophy', phase: 9, available: true },
      { label: 'Settings', href: '/settings', icon: 'Settings', phase: 2, available: true },
    ],
  },
];
