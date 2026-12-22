export interface NavItem {
  label: string;
  href: string;
  icon: string;
  phase: number;
  available: boolean;
}

export interface NavGroup {
  id: string;
  title: string;
  icon: string;
  items: NavItem[];
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    title: 'Overview',
    icon: 'LayoutCellsLarge',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard', phase: 1, available: true },
      { label: 'Activity', href: '/activity', icon: 'Activity', phase: 3, available: true },
      { label: 'Productivity', href: '/productivity', icon: 'Gauge', phase: 6, available: true },
    ],
  },
  {
    id: 'github',
    title: 'GitHub',
    icon: 'LogoGithub',
    items: [
      { label: 'Repositories', href: '/repositories', icon: 'FolderGit2', phase: 3, available: true },
      { label: 'Commits', href: '/commits', icon: 'GitCommitHorizontal', phase: 3, available: true },
      { label: 'Pull Requests', href: '/pull-requests', icon: 'GitPullRequest', phase: 3, available: true },
      { label: 'Issues', href: '/issues', icon: 'CircleDot', phase: 3, available: true },
      { label: 'Technologies', href: '/technologies', icon: 'Cpu', phase: 3, available: true },
    ],
  },
  {
    id: 'journey',
    title: 'Developer Journey',
    icon: 'Compass',
    items: [
      { label: 'Projects', href: '/projects', icon: 'Kanban', phase: 7, available: true },
      { label: 'Developer Journal', href: '/journal', icon: 'BookOpen', phase: 7, available: true },
      { label: 'Focus Sessions', href: '/focus-sessions', icon: 'Timer', phase: 6, available: true },
      { label: 'Standup & Digest', href: '/standup', icon: 'ClipboardList', phase: 8, available: true },
      { label: 'Goals', href: '/goals', icon: 'Target', phase: 7, available: true },
      { label: 'Achievements', href: '/achievements', icon: 'Award', phase: 7, available: true },
    ],
  },
  {
    id: 'devtools',
    title: 'Dev Tools',
    icon: 'Wrench',
    items: [
      { label: 'Snippets Vault', href: '/snippets', icon: 'Code2', phase: 8, available: true },
      { label: 'Dev Toolbox', href: '/toolbox', icon: 'Wrench', phase: 8, available: true },
    ],
  },
  {
    id: 'wrapped',
    title: 'Wrapped & System',
    icon: 'Flame',
    items: [
      { label: 'Monthly Wrapped', href: '/wrapped/monthly', icon: 'Calendar', phase: 8, available: true },
      { label: 'Yearly Wrapped', href: '/wrapped/yearly', icon: 'Trophy', phase: 9, available: true },
      { label: 'Settings', href: '/settings', icon: 'Settings', phase: 2, available: true },
    ],
  },
];
