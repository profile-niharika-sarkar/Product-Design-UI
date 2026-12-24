import { describe, expect, it } from 'vitest';
import Local from '../../src/ui/adapters/local.js';
import { validateEnquiry, SERVICES, BUDGETS, STARTS, CHANNELS } from '../../src/enquiry/schema.js';
import { enquiryData } from '../../src/enquiry/summary.js';
import { createApp } from '../../server/app.js';
import { readEnv } from '../../server/env.js';

const good = { name: 'Test Visitor', phone: '+91 90000 00001', email: 'T@Example.com', service: SERVICES[0].id, budget: BUDGETS[0], start: STARTS[0], channel: CHANNELS[0], requirements: 'A made-up requirement.', consent: true, privacy: true };

describe('enquiry validation', () => {
  it('accepts a complete form and normalises it', () => {
    const r = validateEnquiry({ ...good, source: 'instagram' });
    expect(r.ok).toBe(true); expect(r.value).toMatchObject({ phone: '+919000000001', email: 't@example.com', source: 'Instagram' });
  });
  it('flags every missing field', () => expect(Object.keys(validateEnquiry({}).errors).sort()).toEqual(['budget', 'channel', 'consent', 'email', 'name', 'phone', 'privacy', 'requirements', 'service', 'start']));
  it('refuses bad numbers, emails and consent that is not a real yes', () => {
    for (const phone of ['12345', 'call me 9000000001', '+1234567890123456789']) expect(validateEnquiry({ ...good, phone }).errors.phone).toBeTruthy();
    expect(validateEnquiry({ ...good, email: 'a@b' }).errors.email).toBeTruthy();
    expect(validateEnquiry({ ...good, consent: 'false' }).errors.consent).toBeTruthy();
  });
});

describe('enquiry becomes a lead', () => {
  it('adds one lead, alerts the owner, and does not duplicate or rename on a repeat', async () => {
    const api = Local.createLocalAdapter({ storage: null }); await api.init();
    const { store } = api._internals, before = store.contacts().length;
    const send = (over, ref) => api.call('enquiry', enquiryData(validateEnquiry({ ...good, ...over }).value, ref));
    await send({}, 'NDG-1'); await send({ name: 'Someone Else' }, 'NDG-2');
    expect(store.contacts().length).toBe(before + 1);
    const lead = store.contactByPhone('+919000000001');
    expect(lead).toMatchObject({ name: 'Test Visitor', source: 'Website' });
    expect(store.eventsFor(lead.id).filter(e => e.type === 'note').map(e => e.data.reference)).toEqual(['NDG-1', 'NDG-2']);
    expect(store.thread('actor:' + lead.ownerId).at(-1).text).toContain('another enquiry');
  });
});

describe('enquiry endpoint when not switched on', () => {
  const { handle } = createApp({ env: readEnv({ ENQUIRY_WHATSAPP_NUMBER: '+91 90000-00000' }) });
  it('reports demo mode and refuses to accept', async () => {
    expect(await (await handle(new Request('http://x/api/enquiry'))).json()).toEqual({ live: false, whatsapp: '919000000000' });
    expect((await handle(new Request('http://x/api/enquiry', { method: 'POST', headers: { 'x-requested-with': 'nudge' }, body: '{}' }))).status).toBe(503);
  });
});

describe('pipeline and analytics', () => {
  it('has the seven stages and counts how far each lead got, even after it is lost', async () => {
    const api = Local.createLocalAdapter({ storage: null }); await api.init();
    await api.call('reset', { actorId: 'u_owner', demo: false });
    const config = await api.call('config');
    expect(config.stages.map(s => s.label)).toEqual(['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won', 'Lost']);
    const add = async name => (await api.call('addLead', { actorId: 'u_owner', name, value: 1000 })).contact.id;
    const [a, b] = [await add('Test A'), await add('Test B')];
    await api.call('moveStage', { actorId: 'u_owner', id: a, stage: 'quoted' });
    await api.call('moveStage', { actorId: 'u_owner', id: a, stage: 'lost' });
    await api.call('moveStage', { actorId: 'u_owner', id: b, stage: 'won' });
    const i = await api.call('insights', { actorId: 'u_owner' });
    expect(i.conversion.map(c => c.count)).toEqual([2, 2, 2, 1, 1]);
    expect(i.weekly.at(-1).count).toBe(2);
    expect(i.revenue.at(-1).value).toBe(1000);
  });
});
