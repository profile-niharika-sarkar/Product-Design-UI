import {
  Boxes,
  ChartLine,
  ClipboardList,
  FileChartColumn,
  LayoutDashboard,
  Settings,
  Sparkles,
  TrendingUp,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import type { Permission } from '@/domain/permissions.ts';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  permission: Permission;
  group: 'Overview' | 'Operations' | 'Intelligence' | 'Workspace';
}

export const NAV: NavItem[] = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard:view', group: 'Overview' },
  { to: '/app/inventory', label: 'Inventory', icon: Boxes, permission: 'inventory:view', group: 'Operations' },
  { to: '/app/procurement', label: 'Procurement', icon: ClipboardList, permission: 'po:view', group: 'Operations' },
  { to: '/app/suppliers', label: 'Suppliers', icon: Truck, permission: 'supplier:view', group: 'Operations' },
  { to: '/app/sales', label: 'Sales', icon: ChartLine, permission: 'sales:view', group: 'Intelligence' },
  { to: '/app/forecasting', label: 'Forecasting', icon: TrendingUp, permission: 'forecast:view', group: 'Intelligence' },
  { to: '/app/assistant', label: 'Assistant', icon: Sparkles, permission: 'assistant:use', group: 'Intelligence' },
  { to: '/app/reports', label: 'Reports', icon: FileChartColumn, permission: 'reports:export', group: 'Intelligence' },
  { to: '/app/settings', label: 'Settings', icon: Settings, permission: 'dashboard:view', group: 'Workspace' },
];

export function navItemFor(pathname: string): NavItem | undefined {
  return [...NAV].sort((a, b) => b.to.length - a.to.length).find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
}
