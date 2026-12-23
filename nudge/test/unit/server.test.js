import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import W from '../../src/core/when.js';
import Local from '../../src/ui/adapters/local.js';
import Remote from '../../src/ui/adapters/remote.js';
import { createWhatsApp } from '../../server/whatsapp.js';
import { readArgs } from '../../server/args.js';
import { diff } from '../../server/rows.js';
import { createApp } from '../../server/app.js';
import { readEnv } from '../../server/env.js';

const iso = t => new Date(t).toISOString();

describe('time zones', () => {
  const now = Date.parse('2026-12-08T03:30:00Z');   // Tue 09:00 in Kolkata, Mon 22:30 in New York
  it('reads times in the workspace zone, whatever the machine uses', () => {
    expect(iso(W.withZone('Asia/Kolkata', () => W.parseWhen('fri 4pm', now)).at)).toBe('2026-12-11T10:30:00.000Z');
    expect(iso(W.withZone('America/New_York', () => W.parseWhen('tomorrow 9am', now)).at)).toBe('2026-12-08T14:00:00.000Z');
  });
  it('keeps the wall-clock time across a daylight-saving change', () => {
    const sat = Date.parse('2027-03-13T15:00:00Z');   // 10:00 EST; clocks change on Sunday
    expect(iso(W.withZone('America/New_York', () => W.addDays(sat, 1)))).toBe('2027-03-14T14:00:00.000Z');
    expect(iso(W.withZone('America/New_York', () => W.atTime(sat + W.DAY, 0)))).toBe('2027-03-14T05:00:00.000Z');
  });
  it('formats in the zone and restores the previous one', () => {
    expect(W.withZone('Asia/Kolkata', () => W.formatWhen(now, now))).toBe('Today 9 am');
    expect(W.getZone()).toBe(null);
    expect(() => W.withZone('Asia/Kolkata', () => { throw new Error('x'); })).toThrow(); expect(W.getZone()).toBe(null);
  });
  it('rejects names that are not zones', () => { expect(W.isZone('Asia/Kolkata')).toBe(true); expect(W.isZone('Mars/Base')).toBe(false); expect(W.isZone("x'; drop")).toBe(false); });
});

describe('free-text notes', () => {
  it('saves "Priya called…" as a note, but not unknown names', async () => {
    const api = Local.createLocalAdapter({ storage: null }); await api.init();
    const r = await api.call('bot', { actorId: 'u_owner', text: 'Kavya called, wants blue boxes' });
    expect(r.replies[0].card.title).toBe('Note saved');
    expect((await api.call('bot', { actorId: 'u_owner', text: 'Zoltan called today' })).replies[0].error).toBe(true);
  });
});

describe('request arguments', () => {
  it('types query strings and drops unknown keys', () => expect(readArgs('board', { q: 'a', limits: '{"new":10}', evil: 1 })).toEqual({ q: 'a', limits: { new: 10 } }));
  it('"false" is false', () => expect(readArgs('followUps', { mine: 'false' })).toEqual({ mine: false }));
  it('keeps null only where clearing makes sense', () => expect(readArgs('updateLead', { id: 'a', phone: null, name: null })).toEqual({ id: 'a', phone: null }));
  it('refuses wrong types', () => {
    expect(() => readArgs('addLead', { name: {} })).toThrow(); expect(() => readArgs('scheduleReminder', { at: 1e18 })).toThrow(); expect(() => readArgs('snoozeReminder', { minutes: -5 })).toThrow();
  });
});

describe('saving changes', () => {
  it('writes only what changed', () => {
    const c = { id: 'c1', name: 'A', createdAt: 1, updatedAt: 1, lastTouchAt: 1 }, same = { id: 'c2', name: 'B', createdAt: 1, updatedAt: 1, lastTouchAt: 1 }, meta = {};
    const snap = contacts => ({ contacts, reminders: [], events: [], outbox: [], threads: {}, meta });
    expect(diff(snap([c, same]), snap([c, same]))).toBe(null);
    const d = diff(snap([c, same]), snap([{ ...c, name: 'A2' }]));
    expect(d.leads.put.map(r => r.name)).toEqual(['A2']); expect(d.leads.del).toEqual(['c2']);
  });
});

const cfg = { token: 't', phoneNumberId: '55', appSecret: 's', verifyToken: 'v', workspaceId: 'w', template: '', templateLang: 'en', graphUrl: 'https://graph.example' };
describe('WhatsApp', () => {
  it('accepts only correctly signed webhooks', () => {
    const wa = createWhatsApp(cfg), sig = 'sha256=' + createHmac('sha256', 's').update('{}').digest('hex');
    expect(wa.verifySignature('{}', sig)).toBe(true); expect(wa.verifySignature('{ }', sig)).toBe(false); expect(wa.verifySignature('{}', null)).toBe(false);
    expect(createWhatsApp({ ...cfg, appSecret: '' }).verifySignature('{}', sig)).toBe(false);
  });
  it('ignores other numbers and status updates', () => {
    const msg = id => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: id }, messages: [{ id: 'm', from: '919812300456', type: 'text', text: { body: 'hi' } }] } }] }] });
    expect(createWhatsApp(cfg).parse(msg('55'))).toEqual([{ id: 'm', phone: '+919812300456', name: '', text: 'hi' }]);
    expect(createWhatsApp(cfg).parse(msg('66'))).toEqual([]);
    expect(createWhatsApp(cfg).parse({ entry: [{ changes: [{ value: { metadata: { phone_number_id: '55' }, statuses: [{}] } }] }] })).toEqual([]);
  });
  it('falls back to the template after 24 hours', async () => {
    const sent = [];
    const wa = createWhatsApp({ ...cfg, template: 'nudge' }, async (_, o) => { const b = JSON.parse(o.body); sent.push(b); return b.type === 'text' ? Response.json({ error: { code: 131047 } }, { status: 400 }) : Response.json({ messages: [{ id: 'x' }] }); });
    expect(await wa.send('+919812300456', 'a\nb')).toEqual({ ok: true, id: 'x' });
    expect(sent[1].template.components[0].parameters[0].text).toBe('a · b');
  });
});

describe('remote adapter', () => {
  it('sends reads from the same moment as one request', async () => {
    const calls = [];
    const api = Remote.createRemoteAdapter({ pulseMs: 0, fetchImpl: async (url, o) => { calls.push([o.method, url]); return Response.json({ results: [{ data: 1 }, { error: { code: 'NOT_FOUND', message: 'gone' } }] }, { headers: { 'X-Nudge-Version': '7' } }); } });
    const seen = []; api.onChange(v => seen.push(v));
    const [a, b] = await Promise.allSettled([api.call('kpis'), api.call('leadDetail', { id: 'x' })]);
    expect(calls).toEqual([['POST', '/api/batch']]); expect(a.value).toBe(1); expect(b.reason.code).toBe('NOT_FOUND'); expect(seen).toEqual([7]);
  });
});

describe('without configuration', () => {
  const { handle } = createApp({ env: readEnv({}) });
  it('says what is missing instead of crashing', async () => {
    expect(await (await handle(new Request('http://x/api/session'))).json()).toEqual({ configured: false, missing: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY'] });
    expect((await handle(new Request('http://x/api/index?__path=kpis'))).status).toBe(503);
  });
});
