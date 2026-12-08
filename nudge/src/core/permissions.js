// Role-based permissions, read from config. The same check runs in the server (authoritative) and in the UI
// (only to hide or disable controls).
import { forbidden } from './errors.js';

export function can(config, actor, perm) {
  if (!actor) return false;
  const list = config.roles?.[actor.role] || [];
  return list.includes('*') || list.includes(perm);
}

const WHAT = {
  'lead.delete': 'delete leads', 'data.restore': 'restore backups', 'data.backup': 'download full backups',
  'config.update': 'change settings', 'team.manage': 'manage the team', 'simulate': 'use the simulator',
};

export function assertCan(config, actor, perm) {
  if (!can(config, actor, perm)) {
    const owners = 'the owner';
    throw forbidden(`Only ${owners} can ${WHAT[perm] || perm.replace('.', ' ')}.`);
  }
}
