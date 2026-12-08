// The WhatsApp "brain": parses a message into an intent, calls the service layer, and words the reply.
// No business rules live here; they are in services.js and config.js.
import { parseWhen, formatWhen, localDayRange } from './when.js';
import { stageOf, stageLabel, stageIds, openStageIds } from './config.js';
import { fmtPhone, money, normPhone, parseAmount } from './format.js';
import { DomainError } from './errors.js';

const DAY = 864e5;
const PHONE_RE = /(\+?\d[\d\s-]{7,}\d)/;

export function createBot({ store, services, now = services.now }) {
  const cfg = () => services.config();
  const off = () => cfg().business.tzOffsetMin;
  const fmt = (t) => formatWhen(t, now(), off());
  const cash = (v) => money(cfg(), v);
  const icon = (stage) => stageOf(cfg(), stage)?.icon || '•';
  const first = (c) => c.name.split(' ')[0];
  const reply = (text, effects = []) => ({ replies: [text], notify: [], effects });

  function resolve(tokens) {
    // Longest leading run of words that identifies exactly one contact.
    const all = store.allContacts();
    for (let k = Math.min(4, tokens.length); k >= 1; k--) {
      const qs = tokens.slice(0, k).join(' ').toLowerCase().replace(/[^\p{L}\p{N}\s+]/gu, '').trim();
      if (!qs) continue;
      const qd = qs.replace(/\D/g, '');
      let hits = all.filter((c) => c.name.toLowerCase() === qs || (qd.length >= 5 && c.phone && c.phone.endsWith(qd)));
      if (!hits.length) hits = all.filter((c) => { const n = c.name.toLowerCase(); return n.startsWith(qs) || (k === 1 && n.split(/\s+/).some((w) => w.startsWith(qs))); });
      if (hits.length === 1) return { contact: hits[0], rest: tokens.slice(k) };
      if (hits.length > 1) return { ambiguous: hits.slice(0, 5) };
    }
    return { contact: null, rest: tokens };
  }
  const ambiguous = (list) => reply('Which one?\n' + list.map((c, i) => `${i + 1}. ${c.name}${c.phone ? ' (' + c.phone.slice(-4) + ')' : ''}`).join('\n') + '\nUse the full name or last 4 digits.');
  const unknown = (args) => reply(`I don't know "${args[0] || ''}". Add them first: *add ${args[0] || 'Name'} 98765 43210*`);
  const withLead = (args, fn) => { const r = resolve(args); if (r.ambiguous) return ambiguous(r.ambiguous); if (!r.contact) return unknown(args); return fn(r.contact, r.rest); };

  function card(c) {
    const ev = store.events(c.id, 4).filter((e) => e.kind !== 'created');
    const lines = [`*${c.name}* ${icon(c.stage)} ${stageLabel(cfg(), c.stage)}${c.value ? ' · ' + cash(c.value) : ''}`];
    if (c.phone) lines.push(`📱 wa.me/${c.phone}`);
    store.openReminders(c.id).slice(0, 3).forEach((r) => lines.push(`⏰ ${fmt(r.due)}${r.text ? ' — ' + r.text : ''}`));
    ev.forEach((e) => lines.push(`• ${e.text}`));
    return lines.join('\n');
  }

  const helpText = () => [
    '*Nudge* — your pocket CRM 📒', '',
    '*add* Priya 98765 43210 wants 50 candles',
    '*note* Priya asked for a discount',
    '*remind* Priya tomorrow 5pm send quote',
    '*done* Priya  _(finish her follow-up)_',
    `*move* Priya quoted  _(${openStageIds(cfg()).join(' · ')})_`,
    '*won* Priya 12000   |   *lost* Priya too pricey',
    '*today*  — your follow-ups',
    '*list* / *list quoted*  — your pipeline',
    '*find* Priya  — her card + WhatsApp link',
    '*undo*  — take back your last change', '',
    'Or just type: _Priya called, wants blue_ — I\'ll save it as a note.',
  ].join('\n');

  const H = {};
  H.add = (me, args) => {
    const text = args.join(' ');
    const pm = text.match(PHONE_RE);
    let name, phone = null, note = '';
    if (pm) { phone = normPhone(cfg(), pm[1]); name = text.slice(0, pm.index).trim(); note = text.slice(pm.index + pm[0].length).trim(); }
    else { const m = text.split(/\s+[-–—:]\s+/); name = m[0].trim(); note = m.slice(1).join(' - ').trim(); }
    name = name.replace(/\s+/g, ' ');
    if (!name) return reply('Who should I add? Try: *add Priya 98765 43210 wants 50 candles*');
    const existing = phone && store.contactByPhone(phone);
    if (existing) {
      const r = note ? services.addNote(me, existing.id, note) : { effects: [] };
      return reply(`👌 Already had *${existing.name}*${note ? ' — noted' : ''}.\n📱 wa.me/${existing.phone}\nNext: *remind ${first(existing)} tomorrow 5pm call*`, r.effects);
    }
    const r = services.addLead(me, { name, phone, note, source: 'team', via: 'whatsapp' });
    const c = r.contact;
    return reply(`✅ Added *${c.name}*${note ? ' — noted' : ''}.\n${c.phone ? '📱 wa.me/' + c.phone + '\n' : ''}Next: *remind ${first(c)} tomorrow 5pm call*`, r.effects);
  };
  H.note = (me, args) => withLead(args, (c, rest) => {
    const text = rest.join(' ').trim();
    if (!text) return reply('What should the note say?');
    return reply(`📝 Noted on *${c.name}*.`, services.addNote(me, c.id, text).effects);
  });
  H.remind = (me, args) => withLead(args, (c, rest) => {
    const w = parseWhen(rest, now(), off(), cfg().reminders);
    if (!w) return reply(`When? Try: *remind ${first(c)} tomorrow 5pm*, *in 2 hours*, or *monday*.`);
    const text = rest.slice(w.used).join(' ').trim();
    const r = services.scheduleReminder(me, c.id, { due: w.ts, text });
    return reply(`⏰ Got it. I'll nudge you ${fmt(w.ts)} about *${c.name}*${text ? ' — ' + text : ''}.`, r.effects);
  });
  H.done = (me, args) => {
    const r0 = resolve(args);
    if (r0.ambiguous) return ambiguous(r0.ambiguous);
    if (!r0.contact) return reply('Who is it done for? Try: *done Priya*');
    const c = r0.contact, r = services.closeFollowUps(me, c.id, r0.rest.join(' ').trim());
    return reply(r.closed ? `✔️ Closed ${r.closed} follow-up${r.closed > 1 ? 's' : ''} for *${c.name}*. Set the next one? *remind ${first(c)} in 3 days*` : `No open follow-ups for *${c.name}*.`, r.effects);
  };
  const moveTo = (me, args, stage) => withLead(args, (c, rest) => {
    let text = rest.join(' ').trim(), value = null;
    if (stage === 'won') { const a = parseAmount(text); if (a) { value = a.value; text = text.replace(a.match, '').trim(); } }
    const r = services.moveStage(me, c.id, { stage, value, reason: stage === 'lost' ? text : undefined });
    if (stage !== 'lost' && text) services.addNote(me, c.id, text);
    const emoji = { won: '🎉', lost: '😕' }[stage] || icon(stage);
    return reply(`${emoji} *${c.name}* → ${stageLabel(cfg(), stage).toLowerCase()}${value ? ' · ' + cash(value) : ''}.`, r.effects);
  });
  H.move = (me, args) => {
    const r = resolve(args);
    if (r.ambiguous) return ambiguous(r.ambiguous);
    const want = (r.rest[0] || '').toLowerCase();
    const st = cfg().stages.find((s) => s.id === want || s.label.toLowerCase() === want);
    if (!r.contact || !st) return reply(`Try: *move Priya quoted*  (${stageIds(cfg()).join(' · ')})`);
    return moveTo(me, [r.contact.name, ...r.rest.slice(1)], st.id);
  };
  H.won = (me, args) => moveTo(me, args, 'won');
  H.lost = (me, args) => moveTo(me, args, 'lost');

  const line = (r) => `• *${r.cname}* — ${fmt(r.due)}${r.text ? ' · ' + r.text : ''}${r.cphone ? '\n  wa.me/' + r.cphone : ''}`;
  H.today = (me) => {
    const [from, to] = localDayRange(now(), off());
    const late = store.overdue(from, me.phone), today = store.remindersBetween(from, to, me.phone);
    if (!late.length && !today.length) return reply('Nothing due today 🎈\nQuiet day — try *list* to see who to chase.');
    const out = [];
    if (late.length) { out.push('*Overdue* 🔴'); late.forEach((r) => out.push(line(r))); out.push(''); }
    if (today.length) { out.push('*Today* 🟢'); today.forEach((r) => out.push(line(r))); }
    return reply(out.join('\n').trim());
  };
  H.list = (me, args) => {
    const want = (args[0] || '').toLowerCase();
    const st = cfg().stages.find((s) => s.id === want || s.label.toLowerCase() === want);
    const open = openStageIds(cfg());
    const rows = store.allContacts().filter((c) => (st ? c.stage === st.id : open.includes(c.stage)));
    if (!rows.length) return reply('No one here yet. Add your first lead: *add Priya 98765 43210*');
    const out = [`*${st ? st.id : 'Open pipeline'}* (${rows.length})`];
    rows.slice(0, 15).forEach((c) => out.push(`${icon(c.stage)} ${c.name}${c.value ? ' · ' + cash(c.value) : ''}`));
    if (rows.length > 15) out.push(`…and ${rows.length - 15} more on the web board`);
    return reply(out.join('\n'));
  };
  H.find = (me, args) => {
    const r = resolve(args);
    if (r.ambiguous) return ambiguous(r.ambiguous);
    if (r.contact) return reply(card(r.contact));
    const q = args.join(' ').toLowerCase();
    const hits = store.searchContacts({ q }).slice(0, 5);
    if (!hits.length) return reply(`No match for "${args.join(' ')}".`);
    return hits.length === 1 ? reply(card(hits[0])) : ambiguous(hits);
  };
  H.info = H.find;
  H.undo = (me) => { const r = services.undo(me); return reply(`↩️ ${r.label}.`, r.effects); };
  H.help = () => reply(helpText());
  H.hi = H.help;

  const ALIAS = {
    n: 'note', r: 'remind', fu: 'remind', followup: 'remind', reminder: 'remind', d: 'done', finish: 'done',
    stage: 'move', mv: 'move', win: 'won', closed: 'won', lose: 'lost', ls: 'list', pipeline: 'list', t: 'today',
    agenda: 'today', f: 'find', search: 'find', who: 'find', new: 'add', lead: 'add', a: 'add', u: 'undo',
    menu: 'help', '?': 'help', hello: 'help', hey: 'help', start: 'help',
  };

  // Typo help: "remnd" → remind. Allow 1 edit for short words, 2 for longer ones.
  function closestCommand(word) {
    if (!word || word.length < 3) return null;
    const dist = (a, b) => {
      const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
      for (let j = 1; j <= b.length; j++) m[0][j] = j;
      for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
        m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      return m[a.length][b.length];
    };
    let best = null, bd = 99;
    for (const c of Object.keys(H)) { const dd = dist(word, c); if (dd < bd) { bd = dd; best = c; } }
    return bd <= (word.length <= 4 ? 1 : 2) && bd > 0 ? best : null;
  }

  function handleTeam(me, text) {
    const tokens = text.trim().split(/\s+/);
    let cmd = tokens[0].toLowerCase().replace(/[^\p{L}?]/gu, '');
    cmd = ALIAS[cmd] ?? cmd;
    try {
      if (cmd && H[cmd]) return H[cmd](me, tokens.slice(1));
      // No command word: if it starts with a known contact, treat it as a note ("Priya called, wants blue").
      const r = resolve(tokens);
      if (r.contact && r.rest.length) return reply(`📝 Noted on *${r.contact.name}*.`, services.addNote(me, r.contact.id, r.rest.join(' ')).effects);
      if (r.ambiguous) return ambiguous(r.ambiguous);
      const guess = closestCommand(cmd);
      if (guess) return reply(`Hmm, not sure what that means 🤔\nDid you mean *${guess}*? Try: *${guess} ${tokens.slice(1).join(' ') || 'Priya'}*`);
      return reply('Hmm, not sure what that means 🤔\n\n' + helpText());
    } catch (e) {
      if (e instanceof DomainError) return reply(`⚠️ ${e.message}`);
      throw e;
    }
  }

  function handleLead(from, text, profileName) {
    const { contact: c, fresh } = services.inbound(from, text, profileName);
    const preview = text.length > 140 ? text.slice(0, 137) + '…' : text;
    const msg = `${fresh ? '🆕 New lead' : '💬 Message'} from *${c.name}*\n"${preview}"\n📱 wa.me/${c.phone}\nReply: *remind ${first(c)} in 1 hour*`;
    return {
      replies: [cfg().autoReply].filter(Boolean),
      notify: store.team().map((t) => ({ to: t.phone, text: msg })),
      effects: [{ type: fresh ? 'inboundLead' : 'inboundMessage', contact: c }],
    };
  }

  function handle(from, text, profileName) {
    from = String(from).replace(/\D/g, '');
    text = String(text || '').trim().slice(0, 4000);
    if (!text) return { replies: [], notify: [], effects: [] };
    const jm = text.match(/^join\s+(\S+)\s*(.*)$/i);
    const code = cfg().joinCode;
    if (jm && code && jm[1] === code && !store.teamMember(from)) {
      const name = (jm[2].trim() || profileName || 'Teammate').slice(0, 40);
      store.addTeam(from, name, now(), 'member');
      return { replies: [`Welcome, *${name}*! 🎉 You're on the team.\n\n${helpText()}`], notify: [], effects: [] };
    }
    const me = services.actor(from);
    return me ? handleTeam(me, text) : handleLead(from, text, profileName);
  }

  function dueNudges() {
    return store.dueReminders(now()).map((r) => ({
      id: r.id, to: r.owner,
      text: `⏰ *Follow up: ${r.cname}*${r.text ? '\n' + r.text : ''}${r.cphone ? '\n📱 wa.me/' + r.cphone : ''}\nWhen done: *done ${r.cname.split(' ')[0]}*`,
    }));
  }

  function digest(member) {
    const c = cfg(), [from, to] = localDayRange(now(), off());
    const late = store.overdue(from, member.phone), today = store.remindersBetween(from, to, member.phone);
    const stale = store.staleLeads(now() - c.digest.staleDays * DAY, c.digest.coldStages, 5);
    const out = [`☀️ Good morning, ${member.name}!`];
    if (!late.length && !today.length) out.push('No follow-ups scheduled today.');
    if (late.length) { out.push('', '*Overdue* 🔴'); late.forEach((r) => out.push(line(r))); }
    if (today.length) { out.push('', '*Today* 🟢'); today.forEach((r) => out.push(line(r))); }
    if (stale.length) {
      out.push('', `*Going cold* 🧊 (no touch in ${c.digest.staleDays}+ days, nothing scheduled)`);
      stale.forEach((x) => out.push(`• ${x.name} ${icon(x.stage)}`));
    }
    return out.join('\n');
  }

  return { handle, dueNudges, digest, helpText, fmtPhone: (p) => fmtPhone(cfg(), p) };
}
