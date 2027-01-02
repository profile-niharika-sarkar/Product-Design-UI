import {
  ChartColumn,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  MessageSquareCode,
  Settings,
  SwatchBook,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  /** Used in the mobile bar, where space is short. */
  shortLabel?: string;
  icon: LucideIcon;
  keywords?: string;
}

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Learn and practise',
    items: [
      { path: '/', label: 'Overview', icon: LayoutDashboard, keywords: 'home dashboard' },
      { path: '/learning', label: 'My Learning', shortLabel: 'Learning', icon: GraduationCap, keywords: 'lessons modules path' },
      { path: '/labs', label: 'Practice Labs', icon: FlaskConical, keywords: 'sandbox' },
      { path: '/challenges', label: 'Challenges', icon: Target, keywords: 'practice tasks' },
      { path: '/assistant', label: 'AI Assistant', shortLabel: 'Assistant', icon: MessageSquareCode, keywords: 'help hint chat' },
    ],
  },
  {
    label: 'Progress',
    items: [
      { path: '/assessment', label: 'Skill Assessment', icon: Trophy, keywords: 'competency level' },
      { path: '/analytics', label: 'Learning Analytics', icon: ChartColumn, keywords: 'activity trends charts' },
    ],
  },
  {
    label: 'Account',
    items: [{ path: '/settings', label: 'Profile & Settings', icon: Settings, keywords: 'preferences' }],
  },
];

/** Reachable from the page finder and the account menu, but not part of the learner's navigation. */
export const designSystemItem: NavItem = {
  path: '/design-system',
  label: 'Design system',
  icon: SwatchBook,
  keywords: 'tokens components colours',
};

export const navItems = navGroups.flatMap((group) => group.items);

const mobilePaths = ['/', '/learning', '/challenges', '/assistant'];
export const mobileItems = navItems.filter((item) => mobilePaths.includes(item.path));

/** The section a path belongs to: /challenges/abc/play belongs to Challenges. */
export const findNavItem = (pathname: string) =>
  [...navItems, designSystemItem].find(({ path }) =>
    path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`),
  );

export const groupLabel = (item: NavItem) => navGroups.find((group) => group.items.includes(item))?.label ?? 'Reference';

/** Pages that fill the window and scroll inside themselves: the playground and the labs. */
export const isWorkspace = (pathname: string) => /^\/(challenges\/[^/]+\/play|labs\/[^/]+)\/?$/.test(pathname);
