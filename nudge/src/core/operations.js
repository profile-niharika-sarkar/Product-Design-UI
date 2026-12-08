// The single list of operations the UI can perform. The HTTP API dispatches these routes; the browser's remote adapter
// builds requests from the same table and the local (demo) adapter calls OPS directly — so all three stay in step.
const num = (v, d) => (v === undefined || v === null || v === '' ? d : Number(v));

export const OPS = {
  kpis: (s, a) => s.kpis(a),
  board: (s, a, x) => s.board(a, { q: x.q, owner: x.owner, filter: x.filter, sort: x.sort, limit: num(x.limit, 30) }),
  lead: (s, a, x) => s.leadDetail(a, x.id),
  addLead: (s, a, x) => s.addLead(a, { name: x.name, phone: x.phone, owner: x.owner, note: x.note }),
  updateLead: (s, a, x) => s.updateLead(a, x.id, { name: x.name, phone: x.phone, owner: x.owner }),
  moveStage: (s, a, x) => s.moveStage(a, x.id, { stage: x.stage, value: x.value, reason: x.reason }),
  addNote: (s, a, x) => s.addNote(a, x.id, x.text),
  scheduleReminder: (s, a, x) => s.scheduleReminder(a, x.id, { due: x.due, text: x.text, owner: x.owner }),
  deleteLead: (s, a, x) => s.deleteLead(a, x.id),
  rescheduleReminder: (s, a, x) => s.rescheduleReminder(a, x.id, { due: x.due, text: x.text, owner: x.owner }),
  snoozeReminder: (s, a, x) => s.snoozeReminder(a, x.id, x.by),
  completeReminder: (s, a, x) => s.completeReminder(a, x.id),
  followUps: (s, a, x) => s.followUps(a, { group: x.group, owner: x.owner, limit: num(x.limit, 100) }),
  outbox: (s, a, x) => s.outbox(a, { kind: x.kind, limit: num(x.limit, 80) }),
  insights: (s, a) => s.insights(a),
  activity: (s, a, x) => s.activity(a, { by: x.by, before: num(x.before, null), limit: num(x.limit, 50) }),
  undo: (s, a) => s.undo(a),
  settings: (s, a) => s.settings(a),
  updateConfig: (s, a, x) => s.updateConfig(a, x),
  exportCsv: (s, a) => s.exportCsv(a),
  backup: (s, a) => s.backup(a),
  restore: (s, a, x) => s.restore(a, x),
};

// [op, method, path]. `:id` segments become x.id; everything else comes from the query (GET) or JSON body.
export const ROUTES = [
  ['kpis', 'GET', '/api/kpis'],
  ['board', 'GET', '/api/board'],
  ['addLead', 'POST', '/api/leads'],
  ['lead', 'GET', '/api/leads/:id'],
  ['updateLead', 'PATCH', '/api/leads/:id'],
  ['deleteLead', 'DELETE', '/api/leads/:id'],
  ['moveStage', 'POST', '/api/leads/:id/stage'],
  ['addNote', 'POST', '/api/leads/:id/notes'],
  ['scheduleReminder', 'POST', '/api/leads/:id/reminders'],
  ['rescheduleReminder', 'PATCH', '/api/reminders/:id'],
  ['snoozeReminder', 'POST', '/api/reminders/:id/snooze'],
  ['completeReminder', 'POST', '/api/reminders/:id/done'],
  ['followUps', 'GET', '/api/followups'],
  ['outbox', 'GET', '/api/outbox'],
  ['insights', 'GET', '/api/insights'],
  ['activity', 'GET', '/api/activity'],
  ['undo', 'POST', '/api/undo'],
  ['settings', 'GET', '/api/settings'],
  ['updateConfig', 'PUT', '/api/settings'],
  ['exportCsv', 'GET', '/api/export.csv'],
  ['backup', 'GET', '/api/backup'],
  ['restore', 'POST', '/api/restore'],
];

const compiled = ROUTES.map(([op, method, path]) => {
  const keys = [];
  const re = new RegExp('^' + path.replace(/[.]/g, '\\.').replace(/:(\w+)/g, (_, k) => (keys.push(k), '(\\d+)')) + '$');
  return { op, method, path, re, keys };
});

export function matchRoute(method, pathname) {
  let pathMatched = false;
  for (const r of compiled) {
    const m = pathname.match(r.re);
    if (!m) continue;
    pathMatched = true;
    if (r.method !== method) continue;
    return { op: r.op, params: Object.fromEntries(r.keys.map((k, i) => [k, Number(m[i + 1])])) };
  }
  return pathMatched ? { methodNotAllowed: true } : null;
}

/** For clients: turn (op, args) into { method, url, body }. */
export function buildRequest(op, args = {}) {
  const r = compiled.find((x) => x.op === op);
  if (!r) throw new Error(`Unknown operation ${op}`);
  const rest = { ...args };
  const url = r.path.replace(/:(\w+)/g, (_, k) => { const v = rest[k]; delete rest[k]; return encodeURIComponent(v); });
  if (r.method === 'GET' || r.method === 'DELETE') {
    const qs = new URLSearchParams(Object.entries(rest).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
    return { method: r.method, url: qs ? `${url}?${qs}` : url, body: undefined };
  }
  return { method: r.method, url, body: rest };
}
