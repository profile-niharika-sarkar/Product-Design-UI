/* core/config */

import P from './permissions.js';
import W from './when.js';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
const deepFreeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };
function deepMerge(a, b) {
  if (!isObj(a) || !isObj(b)) return clone(b === undefined ? a : b);
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    out[k] = !(k in b) ? clone(a[k]) : (isObj(a[k]) && isObj(b[k]) ? deepMerge(a[k], b[k]) : clone(b[k]));
  }
  return out;
}
const DEFAULT_CONFIG = deepFreeze({
  workspaceName: 'My workspace', currency: 'INR', locale: 'en-IN', countryCode: '91',
  timezone: '',   // IANA name such as Asia/Kolkata; empty means the device's own zone (browser demo)
  stages: [
    { id: 'new', label: 'New', type: 'open' }, { id: 'contacted', label: 'Contacted', type: 'open' },
    { id: 'qualified', label: 'Qualified', type: 'open' },
    { id: 'quoted', label: 'Proposal Sent', type: 'open' }, { id: 'negotiating', label: 'Negotiation', type: 'open' },
    { id: 'won', label: 'Won', type: 'won' }, { id: 'lost', label: 'Lost', type: 'lost' },
  ],
  lostReasons: ['Price', 'Timing', 'Went elsewhere', 'No response', 'Other'],
  reminders: { defaultHour: 10, defaultOffsetDays: 1, snoozeMinutes: 120 },
  digestHour: 9,
  coldDays: 5,
  scoring: { value: 35, recency: 30, stage: 20, urgency: 15, valueCap: 100000 },
  autoReply: 'Hi {name}! Thanks for messaging {workspace}. We have your message and someone from the team will reply shortly.',
  permissions: {
    owner: ['*'],
    member: ['lead.create', 'lead.update', 'lead.move', 'note.create', 'reminder.manage', 'undo', 'data.export', 'clock.control'],
    customer: ['message.inbound'],
  },
  boardPageSize: 5, activityPageSize: 15, undoDepth: 20,
});
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
function validateConfig(input, base = DEFAULT_CONFIG) {
  const merged = deepMerge(base, input || {});
  const c = Object.fromEntries(Object.keys(DEFAULT_CONFIG).map(k => [k, merged[k] === undefined ? DEFAULT_CONFIG[k] : merged[k]]));   // unknown keys are dropped
  const errors = [], issues = [];   // issues: [{ path, message }] so a form can point at the field
  const need = (ok, msg, path = '') => { if (!ok) { errors.push(msg); issues.push({ path, message: msg }); } };
  need(typeof c.workspaceName === 'string' && c.workspaceName.trim().length > 0 && c.workspaceName.length <= 60, 'Workspace name must be 1–60 characters.', 'workspaceName');
  need(/^[A-Z]{3}$/.test(c.currency || ''), 'Currency must be a 3-letter code such as INR.', 'currency');
  need(c.timezone === '' || W.isZone(c.timezone), 'Pick a time zone from the list.', 'timezone');
  need(/^\d{1,4}$/.test(c.countryCode || ''), 'Country code must be 1–4 digits.', 'countryCode');
  if (!Array.isArray(c.stages)) need(false, 'Stages must be a list.', 'stages');
  else {
    need(c.stages.length >= 3 && c.stages.length <= 10, 'Use between 3 and 10 pipeline stages.', 'stages');
    const ids = new Set();
    c.stages.forEach((s, i) => {
      need(s && /^[a-z][a-z0-9-]{0,23}$/.test(s.id || ''), `Stage ${i + 1} needs a short lowercase id.`, `stages.${i}.label`);
      need(s && typeof s.label === 'string' && s.label.trim() && s.label.length <= 24, `Stage ${i + 1} needs a label (24 characters max).`, `stages.${i}.label`);
      need(s && ['open', 'won', 'lost'].includes(s.type), `Stage ${i + 1} type must be open, won or lost.`, `stages.${i}.type`);
      need(!(s && ids.has(s.id)), `Stage id "${s.id}" is used twice.`, `stages.${i}.label`);
      if (s) ids.add(s.id);
    });
    const count = t => c.stages.filter(s => s && s.type === t).length;
    need(count('open') >= 1, 'Keep at least one open stage.', 'stages.type.open');
    need(count('won') === 1, 'Exactly one stage must be the Won stage.', 'stages.type.won');
    need(count('lost') === 1, 'Exactly one stage must be the Lost stage.', 'stages.type.lost');
  }
  need(Array.isArray(c.lostReasons) && c.lostReasons.length >= 1 && c.lostReasons.length <= 12
    && c.lostReasons.every(r => typeof r === 'string' && r.trim() && r.length <= 40), 'Lost reasons: between 1 and 12, each under 40 characters.', 'lostReasons');
  need(int(c.reminders && c.reminders.defaultHour, 0, 23), 'Default reminder hour must be 0–23.', 'reminders.defaultHour');
  need(int(c.reminders && c.reminders.defaultOffsetDays, 0, 14), 'Default reminder offset must be 0–14 days.', 'reminders.defaultOffsetDays');
  need(int(c.reminders && c.reminders.snoozeMinutes, 5, 10080), 'Snooze must be 5–10080 minutes.', 'reminders.snoozeMinutes');
  need(int(c.digestHour, 0, 23), 'Morning digest hour must be 0–23.', 'digestHour');
  need(int(c.coldDays, 1, 90), 'Cold-lead threshold must be 1–90 days.', 'coldDays');
  const w = c.scoring || {}, keys = ['value', 'recency', 'stage', 'urgency'];
  need(keys.every(k => typeof w[k] === 'number' && w[k] >= 0 && w[k] <= 100), 'Scoring weights must be numbers from 0 to 100.', 'scoring.weights');
  need(keys.reduce((s, k) => s + (+w[k] || 0), 0) > 0, 'At least one scoring weight must be above 0.', 'scoring.weights');
  need(typeof w.valueCap === 'number' && w.valueCap > 0, 'Scoring value cap must be above 0.', 'scoring.valueCap');
  need(typeof c.autoReply === 'string' && c.autoReply.length <= 500, 'Auto-reply must be 500 characters or fewer.', 'autoReply');
  const perms = c.permissions || {}, known = Object.keys(P.CATALOG);
  for (const role of P.ROLES) need(Array.isArray(perms[role]) && perms[role].every(p => p === '*' || known.includes(p)), `Permissions for "${role}" contain an unknown entry.`, 'permissions');
  need(Array.isArray(perms.owner) && (perms.owner.includes('*') || perms.owner.includes('config.update')), 'Owners must keep the right to change settings.', 'permissions');
  need(int(c.boardPageSize, 2, 50), 'Board page size must be 2–50.', 'boardPageSize');
  need(int(c.activityPageSize, 5, 100), 'Activity page size must be 5–100.', 'activityPageSize');
  need(int(c.undoDepth, 1, 100), 'Undo depth must be 1–100.', 'undoDepth');
  return { ok: errors.length === 0, errors, issues, value: errors.length ? null : deepFreeze(c) };
}
const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/^(\d)/, 's$1').slice(0, 24) || 'stage';
export default { DEFAULT_CONFIG, validateConfig, deepMerge, deepFreeze, clone, slugify };
