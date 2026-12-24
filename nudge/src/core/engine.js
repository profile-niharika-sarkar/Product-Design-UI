/* core/engine · wires store + services + bot + scheduler. The browser demo and the server both run this. */

import P from './permissions.js';
import C from './config.js';
import Svc from './services.js';
import Bot from './bot.js';
import Sch from './scheduler.js';
import F from './format.js';
import Seed from '../seed/demo.js';

/** onPost(threadId, message) sees every chat message as it is stored (the server uses it to send real WhatsApp messages). */
function createEngine({ store, clock = Sch.createClock(), onPost = null }) {
  const configRef = { get: () => store.meta('config') || C.DEFAULT_CONFIG };
  const perms = P.createPermissions(configRef.get);
  const services = Svc.createServices({ store, clock, configRef, perms });
  const post = (threadId, msg) => { const m = store.appendMessage(threadId, { id: services.uid('m'), at: clock.now(), ...msg }); if (onPost) onPost(threadId, m); return m; };
  const scheduler = Sch.createScheduler({ store, clock, configRef, post, uid: services.uid });
  const bot = Bot.createBot({ services, clock, configRef });

  /** One inbound WhatsApp message, from a team member or a customer. */
  function deliver(actorId, text, { name } = {}) {
    return store.transaction(() => {
      if (String(actorId).startsWith('cust:')) {
        const phone = F.normPhone(actorId.slice(5), configRef.get().countryCode) || actorId.slice(5), threadId = 'cust:' + phone;
        post(threadId, { from: 'me', text });
        const res = services.inbound('cust:' + phone, { phone, name, text });
        if (res.autoReply) post(threadId, { from: 'nudge', text: res.autoReply, auto: true });
        if (res.contact.ownerId) post('actor:' + res.contact.ownerId, {
          from: 'nudge', text: res.created ? `📥 New WhatsApp lead: *${res.contact.name}*` : `💬 *${res.contact.name}* sent a message`,
          card: { title: res.created ? 'New lead' : 'Customer message', tone: 'acc', rows: [['From', res.contact.name], ['Message', text]] },
          actions: [{ label: 'Open lead', ui: 'open', id: res.contact.id }, { label: 'Remind me tomorrow', say: `remind ${res.contact.name} tomorrow reply to message` }] });
        return [];
      }
      const threadId = 'actor:' + actorId;
      services.actor(actorId);
      post(threadId, { from: 'me', text });
      const replies = bot.handle(actorId, text);
      replies.forEach(r => post(threadId, { from: 'nudge', ...r }));
      return replies;
    });
  }

  /** One submission of the public enquiry form: saves the lead and tells its owner. */
  function enquire(data) {
    return store.transaction(() => {
      const { contact, created } = services.enquiry(data);
      if (contact.ownerId) post('actor:' + contact.ownerId, {
        from: 'nudge', text: created ? `📝 New website enquiry: *${contact.name}*` : `📝 *${contact.name}* sent another enquiry`,
        card: { title: created ? 'New lead' : 'Repeat enquiry', tone: 'acc', rows: [['Reference', data.reference], ['Details', data.summary]] },
        actions: [{ label: 'Open lead', ui: 'open', id: contact.id }, { label: 'Remind me tomorrow', say: `remind ${contact.name} tomorrow reply to enquiry` }] });
      return { created, contactId: contact.id };
    });
  }

  const threadView = ({ threadId, actorId }) => {
    const top = actorId && !String(actorId).startsWith('cust:') ? services.undoPeek(actorId) : null;
    return store.thread(threadId).map(m => m.undoId ? { ...m, canUndo: !!top && top.id === m.undoId } : m);
  };

  /** Replays the sample week. `as` maps the script's people to real ones. */
  function seed(as = id => id) {
    const report = Seed.seedDemo({ clock, deliver: (who, text, opts) => deliver(as(who), text, opts), tick: scheduler.tick });
    services.clearUndo();
    return report;
  }

  const byActor = name => a => services[name](a.actorId, a);
  const ops = {
    config: () => configRef.get(), team: () => services.team(), permissions: a => services.permissions(a.actorId),
    ...Object.fromEntries(['board', 'kpis', 'followUps', 'outbox', 'insights', 'activity', 'leadDetail', 'undoPeek', 'exportCsv', 'backup',
      'addLead', 'updateLead', 'deleteLead', 'moveStage', 'addNote', 'scheduleReminder', 'rescheduleReminder', 'snoozeReminder',
      'completeReminder', 'undo', 'updateConfig'].map(n => [n, byActor(n)])),
    thread: threadView,
    bot: ({ actorId, text, name }) => { const replies = deliver(actorId, text, { name }); scheduler.tick(); return { replies }; },
  };
  return { store, clock, configRef, perms, services, scheduler, bot, deliver, enquire, seed, ops };
}

/** Plain-text version of a chat message, for real WhatsApp (which has no cards or buttons). */
function messageText(m) {
  const card = m.card ? [m.text ? '' : `*${m.card.title}*`, ...(m.card.rows || []).map(([k, v]) => `${k}: ${v}`), ...(m.card.list || []).map(x => `• ${x}`)] : [];
  return [m.text, ...card].filter(Boolean).join('\n');
}

export default { createEngine, messageText };
