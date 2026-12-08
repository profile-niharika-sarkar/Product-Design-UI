// The "brain": turns a WhatsApp text from a team member (or a stranger = new lead) into DB changes + replies.
const { parseWhen, formatWhen, localDayRange } = require('./when');

const STAGE_ICON = { new: '🆕', talking: '💬', quoted: '📄', won: '✅', lost: '❌' };
const DAY = 86400e3;

function createBot({ store, now = () => Date.now(), offsetMin = 330, defaultCC = '91', joinCode = '', staleDays = 3 }) {
  // ---------- helpers ----------
  const normPhone = (raw) => {
    let d = String(raw || '').replace(/\D/g, '');
    if (!d) return null;
    d = d.replace(/^0+/, '');
    if (d.length === 10 && defaultCC) d = defaultCC + d;
    return d;
  };
  const PHONE_RE = /(\+?\d[\d\s-]{7,}\d)/;
  const waLink = (c) => (c.phone ? `wa.me/${c.phone}` : null);
  const fmt = (ts) => formatWhen(ts, now(), offsetMin);
  const money = (v) => (v ? `₹${Number(v).toLocaleString('en-IN')}` : '');
  const nameOf = (p) => store.teamMember(p)?.name || p;

  function resolve(tokens) {
    // Longest leading run of words that identifies exactly one contact.
    const all = store.allContacts();
    for (let k = Math.min(4, tokens.length); k >= 1; k--) {
      const qs = tokens.slice(0, k).join(' ').toLowerCase().replace(/[^\p{L}\p{N}\s+]/gu, '').trim();
      if (!qs) continue;
      const qd = qs.replace(/\D/g, '');
      let hits = all.filter((c) => c.name.toLowerCase() === qs || (qd.length >= 5 && c.phone && c.phone.endsWith(qd)));
      if (!hits.length) {
        hits = all.filter((c) => {
          const n = c.name.toLowerCase();
          return n.startsWith(qs) || n.split(/\s+/).some((w) => w.startsWith(qs) && k === 1);
        });
      }
      if (hits.length === 1) return { contact: hits[0], rest: tokens.slice(k) };
      if (hits.length > 1) return { ambiguous: hits.slice(0, 5) };
    }
    return { contact: null, rest: tokens };
  }

  function log(contact, kind, text, by) {
    store.addEvent(contact.id, kind, text, by, now());
    store.touch(contact.id, now());
  }

  function card(c) {
    const ev = store.events(c.id, 4).filter((e) => e.kind !== 'created');
    const rem = store.openReminders(c.id);
    const lines = [`*${c.name}* ${STAGE_ICON[c.stage]} ${c.stage}${c.value ? ' · ' + money(c.value) : ''}`];
    if (c.phone) lines.push(`📱 ${waLink(c)}`);
    rem.slice(0, 3).forEach((r) => lines.push(`⏰ ${fmt(r.due)}${r.text ? ' — ' + r.text : ''}`));
    ev.forEach((e) => lines.push(`• ${e.text}`));
    return lines.join('\n');
  }

  const helpText = () =>
    [
      '*Nudge* — your pocket CRM 📒',
      '',
      '*add* Priya 98765 43210 wants 50 candles',
      '*note* Priya asked for a discount',
      '*remind* Priya tomorrow 5pm send quote',
      '*done* Priya  _(finish her follow-up)_',
      '*move* Priya quoted  _(new · talking · quoted)_',
      '*won* Priya 12000   |   *lost* Priya too pricey',
      '*today*  — your follow-ups',
      '*list* / *list quoted*  — your pipeline',
      '*find* Priya  — her card + WhatsApp link',
      '',
      'Or just type: _Priya called, wants blue_ — I\'ll save it as a note.',
    ].join('\n');

  // ---------- command handlers ----------
  const H = {};

  H.add = (me, args) => {
    const text = args.join(' ');
    const pm = text.match(PHONE_RE);
    let name, phone = null, note = '';
    if (pm) {
      phone = normPhone(pm[1]);
      name = text.slice(0, pm.index).trim();
      note = text.slice(pm.index + pm[0].length).trim();
    } else {
      const m = text.split(/\s+[-–—:]\s+/);
      name = m[0].trim();
      note = m.slice(1).join(' - ').trim();
    }
    name = name.replace(/\s+/g, ' ');
    if (!name) return reply('Who should I add? Try: *add Priya 98765 43210 wants 50 candles*');
    let c = phone ? store.contactByPhone(phone) : null;
    let created = false;
    if (!c) {
      c = store.addContact({ name, phone, owner: me.phone }, now());
      log(c, 'created', `Added by ${me.name}`, me.phone);
      created = true;
    }
    if (note) log(c, 'note', note, me.phone);
    return reply(`${created ? '✅ Added' : '👌 Already had'} *${c.name}*${note ? ' — noted' : ''}.\n${waLink(c) ? '📱 ' + waLink(c) + '\n' : ''}Next: *remind ${c.name.split(' ')[0]} tomorrow 5pm call*`);
  };

  H.note = (me, args) => {
    const r = resolve(args);
    if (r.ambiguous) return ambiguous(r.ambiguous);
    if (!r.contact) return reply(`I don't know "${args[0] || ''}". Add them first: *add ${args[0] || 'Name'} 98765 43210*`);
    const text = r.rest.join(' ').trim();
    if (!text) return reply('What should the note say?');
    log(r.contact, 'note', text, me.phone);
    return reply(`📝 Noted on *${r.contact.name}*.`);
  };

  H.remind = (me, args) => {
    const r = resolve(args);
    if (r.ambiguous) return ambiguous(r.ambiguous);
    if (!r.contact) return reply(`I don't know "${args[0] || ''}". Add them first: *add ${args[0] || 'Name'} 98765 43210*`);
    const w = parseWhen(r.rest, now(), offsetMin);
    if (!w) return reply('When? Try: *remind ' + r.contact.name.split(' ')[0] + ' tomorrow 5pm*, *in 2 hours*, or *monday*.');
    const text = r.rest.slice(w.used).join(' ').trim();
    store.addReminder(r.contact.id, me.phone, w.ts, text);
    log(r.contact, 'reminder', `Follow-up set for ${fmt(w.ts)}${text ? ': ' + text : ''}`, me.phone);
    return reply(`⏰ Got it. I'll nudge you ${fmt(w.ts)} about *${r.contact.name}*${text ? ' — ' + text : ''}.`);
  };

  H.done = (me, args) => {
    const r = resolve(args);
    if (r.ambiguous) return ambiguous(r.ambiguous);
    if (!r.contact) return reply('Who is it done for? Try: *done Priya*');
    const n = store.doneReminders(r.contact.id, now());
    const text = r.rest.join(' ').trim();
    if (text) log(r.contact, 'note', text, me.phone);
    else log(r.contact, 'note', 'Follow-up done', me.phone);
    return reply(n ? `✔️ Closed ${n} follow-up${n > 1 ? 's' : ''} for *${r.contact.name}*. Set the next one? *remind ${r.contact.name.split(' ')[0]} in 3 days*` : `No open follow-ups for *${r.contact.name}*.`);
  };

  const moveTo = (me, args, stage, withValue) => {
    const r = resolve(args);
    if (r.ambiguous) return ambiguous(r.ambiguous);
    if (!r.contact) return reply(`I don't know "${args[0] || ''}".`);
    let value = null;
    let rest = r.rest.join(' ');
    if (withValue === 'won') {
      const m = rest.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?/i);
      if (m) { value = parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1); rest = rest.replace(m[0], '').trim(); }
    }
    store.setStage(r.contact.id, stage, now(), value);
    if (stage === 'won' || stage === 'lost') store.doneReminders(r.contact.id, now());
    log(r.contact, 'stage', `Moved to ${stage}${value ? ' · ' + money(value) : ''}${rest ? ' — ' + rest : ''}`, me.phone);
    const emoji = { won: '🎉', lost: '😕' }[stage] || STAGE_ICON[stage];
    return reply(`${emoji} *${r.contact.name}* → ${stage}${value ? ' · ' + money(value) : ''}.`);
  };
  H.move = (me, args) => {
    const r = resolve(args);
    if (r.ambiguous) return ambiguous(r.ambiguous);
    const stage = (r.rest[0] || '').toLowerCase();
    if (!r.contact || !['new', 'talking', 'quoted', 'won', 'lost'].includes(stage)) return reply('Try: *move Priya quoted*  (new · talking · quoted · won · lost)');
    return moveTo(me, [r.contact.name, ...r.rest.slice(1)].map((x) => x), stage, stage === 'won' ? 'won' : null);
  };
  H.won = (me, args) => moveTo(me, args, 'won', 'won');
  H.lost = (me, args) => moveTo(me, args, 'lost');

  H.today = (me) => {
    const [from, to] = localDayRange(now(), offsetMin);
    const late = store.overdue(from, me.phone);
    const today = store.remindersBetween(from, to, me.phone);
    if (!late.length && !today.length) return reply('Nothing due today 🎈\nQuiet day — try *list* to see who to chase.');
    const out = [];
    if (late.length) { out.push('*Overdue* 🔴'); late.forEach((r) => out.push(line(r))); out.push(''); }
    if (today.length) { out.push('*Today* 🟢'); today.forEach((r) => out.push(line(r))); }
    return reply(out.join('\n').trim());
  };
  const line = (r) => `• *${r.cname}* — ${fmt(r.due)}${r.text ? ' · ' + r.text : ''}${r.cphone ? '\n  wa.me/' + r.cphone : ''}`;

  H.list = (me, args) => {
    const stage = (args[0] || '').toLowerCase();
    const all = store.allContacts();
    let rows;
    if (['new', 'talking', 'quoted', 'won', 'lost'].includes(stage)) rows = all.filter((c) => c.stage === stage);
    else rows = all.filter((c) => ['new', 'talking', 'quoted'].includes(c.stage));
    if (!rows.length) return reply('No one here yet. Add your first lead: *add Priya 98765 43210*');
    const out = [`*${stage || 'Open pipeline'}* (${rows.length})`];
    rows.slice(0, 15).forEach((c) => out.push(`${STAGE_ICON[c.stage]} ${c.name}${c.value ? ' · ' + money(c.value) : ''}`));
    if (rows.length > 15) out.push(`…and ${rows.length - 15} more on the web board`);
    return reply(out.join('\n'));
  };

  H.find = (me, args) => {
    const r = resolve(args);
    if (r.ambiguous) return ambiguous(r.ambiguous);
    if (r.contact) return reply(card(r.contact));
    const q = args.join(' ').toLowerCase();
    const hits = store.allContacts().filter((c) => c.name.toLowerCase().includes(q) || (c.phone || '').includes(q.replace(/\D/g, '') || '§'));
    if (!hits.length) return reply(`No match for "${args.join(' ')}".`);
    if (hits.length === 1) return reply(card(hits[0]));
    return ambiguous(hits.slice(0, 5));
  };
  H.info = H.find;

  H.help = () => reply(helpText());
  H.hi = H.help;

  const ALIAS = {
    n: 'note', r: 'remind', fu: 'remind', followup: 'remind', reminder: 'remind',
    d: 'done', finish: 'done', stage: 'move', mv: 'move', win: 'won', closed: 'won',
    lose: 'lost', ls: 'list', pipeline: 'list', t: 'today', agenda: 'today',
    f: 'find', search: 'find', who: 'find', new: 'add', lead: 'add', a: 'add',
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
    const max = word.length <= 4 ? 1 : 2;
    let best = null, bd = 99;
    for (const c of Object.keys(H)) { const dd = dist(word, c); if (dd < bd) { bd = dd; best = c; } }
    return bd <= max && bd > 0 ? best : null;
  }

  function ambiguous(list) {
    return reply('Which one?\n' + list.map((c, i) => `${i + 1}. ${c.name}${c.phone ? ' (' + c.phone.slice(-4) + ')' : ''}`).join('\n') + '\nUse the full name or last 4 digits.');
  }
  function reply(text) { return { replies: [text], notify: [] }; }

  // ---------- entrypoints ----------
  function handleTeam(me, text) {
    const tokens = text.trim().split(/\s+/);
    let cmd = tokens[0].toLowerCase().replace(/[^\p{L}?]/gu, '');
    cmd = ALIAS[cmd] === undefined ? cmd : ALIAS[cmd];
    if (cmd && H[cmd]) return H[cmd](me, tokens.slice(1));
    // No command word: if it starts with a known contact, treat it as a note ("Priya called, wants blue").
    const r = resolve(tokens);
    if (r.contact && r.rest.length) {
      log(r.contact, 'note', r.rest.join(' '), me.phone);
      return reply(`📝 Noted on *${r.contact.name}*.`);
    }
    if (r.ambiguous) return ambiguous(r.ambiguous);
    const guess = closestCommand(cmd);
    if (guess) return reply(`Hmm, not sure what that means 🤔\nDid you mean *${guess}*? Try: *${guess} ${tokens.slice(1).join(' ') || 'Priya'}*`);
    return reply('Hmm, not sure what that means 🤔\n\n' + helpText());
  }

  function handleLead(from, text, profileName) {
    // Someone outside the team messaged the business number → capture as a lead and tell the team.
    let c = store.contactByPhone(from);
    let fresh = false;
    if (!c) {
      c = store.addContact({ name: profileName || '+' + from, phone: from }, now());
      log(c, 'created', 'Messaged your WhatsApp number', null);
      fresh = true;
    }
    log(c, 'inbound', text, null);
    const preview = text.length > 140 ? text.slice(0, 137) + '…' : text;
    const msg = `${fresh ? '🆕 New lead' : '💬 Message'} from *${c.name}*\n"${preview}"\n📱 wa.me/${c.phone}\nReply: *remind ${c.name.split(' ')[0]} in 1 hour*`;
    return {
      replies: [process.env.AUTO_REPLY ?? 'Thanks for reaching out! We\'ll get back to you shortly. 🙏'].filter(Boolean),
      notify: store.team().map((t) => ({ to: t.phone, text: msg })),
    };
  }

  function handle(from, text, profileName) {
    from = String(from).replace(/\D/g, '');
    text = String(text || '').trim();
    if (!text) return { replies: [], notify: [] };
    let me = store.teamMember(from);
    const jm = text.match(/^join\s+(\S+)\s*(.*)$/i);
    if (jm && joinCode && jm[1] === joinCode) {
      const name = jm[2].trim() || profileName || 'Teammate';
      store.addTeam(from, name, now());
      return { replies: [`Welcome, *${name}*! 🎉 You're on the team.\n\n${helpText()}`], notify: [] };
    }
    if (!me) return handleLead(from, text, profileName);
    return handleTeam(me, text);
  }

  // ---------- scheduled messages ----------
  function dueNudges() {
    return store.dueReminders(now()).map((r) => ({
      id: r.id,
      to: r.owner,
      text: `⏰ *Follow up: ${r.cname}*${r.text ? '\n' + r.text : ''}${r.cphone ? '\n📱 wa.me/' + r.cphone : ''}\nWhen done: *done ${r.cname.split(' ')[0]}*`,
    }));
  }

  function digest(member) {
    const [from, to] = localDayRange(now(), offsetMin);
    const late = store.overdue(from, member.phone);
    const today = store.remindersBetween(from, to, member.phone);
    const stale = store.staleLeads(now() - staleDays * DAY);
    const out = [`☀️ Good morning, ${member.name}!`];
    if (!late.length && !today.length) out.push('No follow-ups scheduled today.');
    if (late.length) { out.push('', '*Overdue* 🔴'); late.forEach((r) => out.push(line(r))); }
    if (today.length) { out.push('', '*Today* 🟢'); today.forEach((r) => out.push(line(r))); }
    if (stale.length) {
      out.push('', `*Going cold* 🧊 (no touch in ${staleDays}+ days, nothing scheduled)`);
      stale.slice(0, 5).forEach((c) => out.push(`• ${c.name} ${STAGE_ICON[c.stage]}`));
    }
    return out.join('\n');
  }

  return { handle, dueNudges, digest, normPhone, helpText };
}

module.exports = { createBot };
