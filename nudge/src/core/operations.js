/* core/operations · one op table shared by both adapters (REST mapping) */

// op → [method, path]. Reads are GET; the remote server resolves the actor from its HttpOnly session cookie.
const ROUTES = Object.freeze({
  session: ['GET', '/api/session'], config: ['GET', '/api/config'], team: ['GET', '/api/team'], permissions: ['GET', '/api/permissions'],
  board: ['GET', '/api/board'], kpis: ['GET', '/api/kpis'], followUps: ['GET', '/api/follow-ups'], outbox: ['GET', '/api/outbox'],
  insights: ['GET', '/api/insights'], activity: ['GET', '/api/activity'], leadDetail: ['GET', '/api/leads/:id'], thread: ['GET', '/api/threads/:threadId'],
  undoPeek: ['GET', '/api/undo'], stats: ['GET', '/api/diagnostics'], exportCsv: ['GET', '/api/export.csv'], backup: ['GET', '/api/backup'],
  addLead: ['POST', '/api/leads'], updateLead: ['PATCH', '/api/leads/:id'], deleteLead: ['DELETE', '/api/leads/:id'],
  moveStage: ['POST', '/api/leads/:id/stage'], addNote: ['POST', '/api/leads/:id/notes'], scheduleReminder: ['POST', '/api/leads/:id/reminders'],
  rescheduleReminder: ['PATCH', '/api/reminders/:rid'], snoozeReminder: ['POST', '/api/reminders/:rid/snooze'], completeReminder: ['POST', '/api/reminders/:rid/done'],
  undo: ['POST', '/api/undo'], updateConfig: ['PUT', '/api/config'], restore: ['POST', '/api/restore'], reset: ['POST', '/api/reset'],
  bot: ['POST', '/api/bot/messages'], inbound: ['POST', '/api/simulate/inbound'], clock: ['POST', '/api/clock'], tick: ['POST', '/api/tick'],
});
const READS = new Set(Object.entries(ROUTES).filter(([, [m]]) => m === 'GET').map(([op]) => op));
function buildRequest(op, args = {}) {
  const route = ROUTES[op];
  if (!route) throw new Error(`Unknown operation "${op}"`);
  const [method, pattern] = route, rest = { ...args };
  const url = pattern.replace(/:(\w+)/g, (_, k) => { const v = rest[k]; delete rest[k]; if (v == null) throw new Error(`Missing :${k} for ${op}`); return encodeURIComponent(v); });
  if (method === 'GET' || method === 'DELETE') {
    const qs = new URLSearchParams(Object.entries(rest).filter(([, v]) => v != null).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)])).toString();
    return { method, url: qs ? `${url}?${qs}` : url, body: null };
  }
  return { method, url, body: rest };
}
function matchRoute(method, path) {
  for (const [op, [m, pattern]] of Object.entries(ROUTES)) {
    if (m !== method) continue;
    const keys = [], re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }).replace(/\./g, '\\.') + '$');
    const hit = path.split('?')[0].match(re);
    if (hit) return { op, params: Object.fromEntries(keys.map((k, i) => [k, decodeURIComponent(hit[i + 1])])) };
  }
  return null;
}
export default { ROUTES, READS, buildRequest, matchRoute };
