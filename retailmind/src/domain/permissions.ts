import type { Role } from './types.ts';

/**
 * Role-based access control. The same matrix is enforced in three places:
 * the UI (hide or disable controls), the data adapters (reject the call),
 * and Postgres row level security (supabase/migrations/0002_rls.sql).
 * The UI check is a convenience; the adapter and database checks are the guard.
 */
export const PERMISSIONS = {
  'dashboard:view': ['admin', 'manager', 'analyst', 'viewer'],
  'inventory:view': ['admin', 'manager', 'analyst', 'viewer'],
  'inventory:adjust': ['admin', 'manager'],
  'product:write': ['admin', 'manager'],
  'product:archive': ['admin'],
  'sales:view': ['admin', 'manager', 'analyst', 'viewer'],
  'forecast:view': ['admin', 'manager', 'analyst', 'viewer'],
  'supplier:view': ['admin', 'manager', 'analyst', 'viewer'],
  'supplier:write': ['admin', 'manager'],
  'po:view': ['admin', 'manager', 'analyst', 'viewer'],
  'po:create': ['admin', 'manager'],
  'po:transition': ['admin', 'manager'],
  'assistant:use': ['admin', 'manager', 'analyst'],
  'reports:export': ['admin', 'manager', 'analyst'],
  'settings:manage': ['admin'],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

export class PermissionError extends Error {
  constructor(permission: Permission) {
    super(`Your role does not allow this action (${permission}). Ask an admin for access.`);
    this.name = 'PermissionError';
  }
}

export function assertCan(role: Role | null | undefined, permission: Permission): void {
  if (!can(role, permission)) throw new PermissionError(permission);
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  manager: 'Operations manager',
  analyst: 'Analyst',
  viewer: 'Viewer',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: 'Full access, including team settings and archiving products.',
  manager: 'Runs inventory and procurement: adjusts stock, raises and progresses purchase orders.',
  analyst: 'Reads everything, exports reports and uses the assistant. Cannot change records.',
  viewer: 'Read-only access to dashboards and records.',
};
