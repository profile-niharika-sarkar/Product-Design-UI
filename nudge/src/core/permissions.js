/* core/permissions */

import E from './errors.js';

const CATALOG = Object.freeze({
  'lead.create': 'add leads', 'lead.update': 'edit lead details', 'lead.move': 'move leads between stages',
  'lead.delete': 'delete leads', 'note.create': 'add notes', 'reminder.manage': 'manage follow-ups',
  'undo': 'undo actions', 'message.inbound': 'message the business', 'data.export': 'export data',
  'data.restore': 'restore backups', 'data.reset': 'reset the workspace', 'config.update': 'change settings',
  'clock.control': 'move the demo clock',
});
const ROLES = ['owner', 'member', 'customer'];
function createPermissions(getConfig) {
  const grants = role => ((getConfig().permissions || {})[role]) || [];
  const can = (actor, perm) => {
    if (!actor) return false;
    const g = grants(actor.role);
    return g.includes('*') || g.includes(perm);
  };
  const assertCan = (actor, perm) => {
    if (!actor) throw E.unauthenticated();
    if (!(perm in CATALOG)) throw new Error('Unknown permission ' + perm);
    if (!can(actor, perm)) throw E.forbidden(perm, CATALOG[perm]);
  };
  const resolve = actor => Object.fromEntries(Object.keys(CATALOG).map(p => [p, can(actor, p)]));
  return { can, assertCan, resolve };
}
export default { CATALOG, ROLES, createPermissions };
