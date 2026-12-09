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
      { label: 'Activity', href: '/activity', icon: 'Activity', phase: 3, available: false },
      { label: 'Productivity', href: '/productivity', icon: 'Gauge', phase: 6, available: false },
    ],
  },
  {
    title: 'GitHub',
    items: [
      { label: 'Repositories', href: '/repositories', icon: 'FolderGit2', phase: 3, available: false },
      { label: 'Commits', href: '/commits', icon: 'GitCommitHorizontal', phase: 3, available: false },
      { label: 'Pull Requests', href: '/pull-requests', icon: 'GitPullRequest', phase: 3, available: false },
      { label: 'Issues', href: '/issues', icon: 'CircleDot', phase: 3, available: false },
      { label: 'Technologies', href: '/technologies', icon: 'Cpu', phase: 3, available: false },
    ],
  },
  {
    title: 'Developer Journey',
    items: [
      { label: 'Projects', href: '/projects', icon: 'Kanban', phase: 7, available: false },
      { label: 'Developer Journal', href: '/journal', icon: 'BookOpen', phase: 7, available: false },
      { label: 'Focus Sessions', href: '/focus-sessions', icon: 'Timer', phase: 6, available: false },
      { label: 'Goals', href: '/goals', icon: 'Target', phase: 7, available: false },
      { label: 'Achievements', href: '/achievements', icon: 'Award', phase: 7, available: false },
    ],
  },
  {
    title: 'Wrapped & System',
    items: [
      { label: 'Monthly Wrapped', href: '/wrapped/monthly', icon: 'Sparkles', phase: 8, available: false },
      { label: 'Yearly Wrapped', href: '/wrapped/yearly', icon: 'Trophy', phase: 9, available: false },
      { label: 'Settings', href: '/settings', icon: 'Settings', phase: 2, available: false },
    ],
  },
];
