// Business rules as data. Every business can override these (config file, env, or the owner's Settings screen);
// code reads them through the helpers below instead of hard-coding stages, scores or times.
import { invalid } from './errors.js';

export const PERMISSIONS = [
  'read', 'lead.create', 'lead.update', 'lead.assign', 'lead.move', 'lead.note', 'lead.delete',
  'reminder.manage', 'undo', 'data.export', 'data.backup', 'data.restore', 'config.update', 'team.manage', 'simulate',
];

export const DEFAULT_CONFIG = Object.freeze({
  business: { name: 'My business', currency: 'INR', locale: 'en-IN', countryCode: '91', tzOffsetMin: 330 },
  // Pipeline stages, in board order. Open stages carry a base priority score; `won` and `lost` are required end states.
  stages: [
    { id: 'new', label: 'New', icon: '🆕', open: true, score: 35 },
    { id: 'talking', label: 'Talking', icon: '💬', open: true, score: 50 },
    { id: 'quoted', label: 'Quoted', icon: '📄', open: true, score: 62 },
    { id: 'won', label: 'Won', icon: '✅' },
    { id: 'lost', label: 'Lost', icon: '❌' },
  ],
  lostReasons: ['Price', 'Timing', 'Chose a competitor', 'No response'],
  reminders: { defaultHour: 10, todayDefaultHour: 17, lateCutoffHour: 16, snoozeMinutes: 60, tomorrowHour: 10 },
  // Morning digest hour (-1 = off) and when a lead counts as "going cold".
  digest: { hour: 9, staleDays: 3, coldStages: ['talking', 'quoted'] },
  // Lead priority (0–100): base score by stage plus these adjustments.
  scoring: { active24h: 12, active3d: 4, quietPerDay: 4, quietMax: 25, overdue: 12, dueSoon: 8, scheduled: 4, noFollowUp: 8, inbound: 6, hot: 65, warm: 45 },
  autoReply: "Thanks for reaching out! We'll get back to you shortly. 🙏",
  joinCode: '',
  roles: {
    owner: ['*'],
    member: ['read', 'lead.create', 'lead.update', 'lead.assign', 'lead.move', 'lead.note', 'reminder.manage', 'undo', 'data.export', 'simulate'],
  },
});

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Deep merge: objects merge, arrays and scalars replace.
export function mergeConfig(base, ...overrides) {
  let out = structuredClone(base);
  for (const o of overrides) {
    if (!isObj(o)) continue;
    const walk = (dst, src) => {
      for (const [k, v] of Object.entries(src)) {
        if (v === undefined) continue;
        if (isObj(v) && isObj(dst[k])) walk(dst[k], v);
        else dst[k] = structuredClone(v);
      }
    };
    walk(out, o);
  }
  return validateConfig(out);
}

const num = (v, lo, hi, name) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw invalid(`${name} must be a number from ${lo} to ${hi}.`);
};
const str = (v, max, name) => {
  if (typeof v !== 'string' || !v.trim() || v.length > max) throw invalid(`${name} must be text up to ${max} characters.`);
};

export function validateConfig(c) {
  str(c.business?.name, 60, 'Business name');
  str(c.business.currency, 3, 'Currency');
  num(c.business.tzOffsetMin, -720, 840, 'Time-zone offset');
  if (!/^\d{0,4}$/.test(String(c.business.countryCode))) throw invalid('Country code must be digits.');
  if (!Array.isArray(c.stages) || c.stages.length < 3 || c.stages.length > 10) throw invalid('Between 3 and 10 stages are needed.');
  const ids = new Set();
  for (const s of c.stages) {
    if (!/^[a-z][a-z0-9_-]{0,23}$/.test(s.id || '')) throw invalid(`Stage id "${s.id}" must be lowercase letters, digits, - or _.`);
    if (ids.has(s.id)) throw invalid(`Stage "${s.id}" appears twice.`);
    ids.add(s.id);
    str(s.label, 24, `Label of stage ${s.id}`);
    if (s.open) num(s.score ?? 0, 0, 100, `Score of stage ${s.id}`);
  }
  if (!ids.has('won') || !ids.has('lost')) throw invalid('Stages must include "won" and "lost".');
  if (c.stages.find((s) => s.id === 'won').open || c.stages.find((s) => s.id === 'lost').open) throw invalid('"won" and "lost" cannot be open stages.');
  if (!c.stages.some((s) => s.open)) throw invalid('At least one open stage is needed.');
  if (!Array.isArray(c.lostReasons) || c.lostReasons.length > 12) throw invalid('Up to 12 lost reasons.');
  c.lostReasons.forEach((r) => str(r, 40, 'Lost reason'));
  const r = c.reminders;
  ['defaultHour', 'todayDefaultHour', 'lateCutoffHour', 'tomorrowHour'].forEach((k) => num(r[k], 0, 23, `Reminder ${k}`));
  num(r.snoozeMinutes, 5, 7 * 24 * 60, 'Snooze minutes');
  num(c.digest.hour, -1, 23, 'Digest hour');
  num(c.digest.staleDays, 1, 60, 'Days before a lead goes cold');
  if (!Array.isArray(c.digest.coldStages) || c.digest.coldStages.some((s) => !ids.has(s))) throw invalid('Cold stages must be existing stage ids.');
  for (const [k, v] of Object.entries(c.scoring)) num(v, 0, 100, `Scoring ${k}`);
  if (c.scoring.warm > c.scoring.hot) throw invalid('The "warm" threshold must not be above "hot".');
  if (typeof c.autoReply !== 'string' || c.autoReply.length > 500) throw invalid('Auto-reply must be up to 500 characters.');
  for (const [role, perms] of Object.entries(c.roles || {})) {
    if (!Array.isArray(perms) || perms.some((p) => p !== '*' && !PERMISSIONS.includes(p))) throw invalid(`Unknown permission in role ${role}.`);
  }
  if (!c.roles?.owner?.includes('*')) throw invalid('The owner role must keep all permissions.');
  return c;
}

// What the owner may change from the Settings screen (roles and time zone stay with the deployment).
export const EDITABLE_KEYS = ['business.name', 'stages', 'lostReasons', 'reminders', 'digest', 'scoring', 'autoReply'];

export const stageOf = (c, id) => c.stages.find((s) => s.id === id);
export const stageLabel = (c, id) => stageOf(c, id)?.label || id;
export const stageIds = (c) => c.stages.map((s) => s.id);
export const openStageIds = (c) => c.stages.filter((s) => s.open).map((s) => s.id);
export const isOpen = (c, id) => !!stageOf(c, id)?.open;
