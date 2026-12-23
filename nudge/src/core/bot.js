/* core/bot · WhatsApp command parser (pure: text in, replies out) */

import E from './errors.js';
import W from './when.js';
import F from './format.js';

const COMMANDS = {
  add: 'add <name> <phone> [value] [note]', note: 'note <lead> <text>', remind: 'remind <lead> <when> [what]',
  done: 'done <lead>', move: 'move <lead> <stage>', won: 'won <lead> [amount]', lost: 'lost <lead> [reason]',
  today: 'today', list: 'list [stage]', find: 'find <text>', undo: 'undo', help: 'help',
};
const ALIASES = { new: 'add', remindme: 'remind', followup: 'remind', fu: 'remind', search: 'find', ls: 'list', '?': 'help', menu: 'help', complete: 'done', win: 'won', lose: 'lost' };
function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
function closestCommand(word) {
  let best = null, d = 3;
  for (const c of Object.keys(COMMANDS)) { const x = levenshtein(word, c); if (x < d) { d = x; best = c; } }
  return best;
}
/** Find the lead named at the start of `text`. Longest exact name wins, then unique prefix, then phone tail. */
function resolveLead(text, dir) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { error: 'missing' };
  if (/^\+?\d[\d-]{3,}$/.test(words[0])) {
    const d = words[0].replace(/\D/g, '');
    const hits = dir.filter(c => (c.phone || '').endsWith(d));
    if (hits.length === 1) return { contact: hits[0], rest: words.slice(1).join(' ') };
  }
  let ambiguous = null;
  for (let k = Math.min(words.length, 4); k >= 1; k--) {
    const cand = words.slice(0, k).join(' ').toLowerCase();
    const exact = dir.filter(c => c.name.toLowerCase() === cand);
    if (exact.length === 1) return { contact: exact[0], rest: words.slice(k).join(' ') };
    const prefix = dir.filter(c => { const n = c.name.toLowerCase(); return n.startsWith(cand + ' ') || (k === 1 && n.split(' ').includes(cand)); });
    if (prefix.length === 1) return { contact: prefix[0], rest: words.slice(k).join(' ') };
    if ((exact.length > 1 || prefix.length > 1) && !ambiguous) ambiguous = (exact.length > 1 ? exact : prefix);
  }
  return ambiguous ? { error: 'ambiguous', options: ambiguous } : { error: 'notfound', query: words[0] };
}

function createBot({ services, clock, configRef }) {
  const cfg = () => configRef.get();
  const fmt = F.createFormat(cfg);
  const say = (text, extra) => ({ text, ...extra });
  const card = (title, rows, extra = {}) => ({ card: { title, rows, tone: extra.tone || 'acc' }, ...extra });
  const findStage = word => {
    const w = String(word || '').toLowerCase().trim();
    if (!w) return null;
    return cfg().stages.find(s => s.id === w || s.label.toLowerCase() === w) || cfg().stages.find(s => s.label.toLowerCase().startsWith(w) || s.id.startsWith(w)) || null;
  };
  function lead(actorId, text, usage) {
    const r = resolveLead(text, services.directory());
    if (r.contact) return r;
    if (r.error === 'missing') throw E.validation(`Which lead? Try \`${usage}\``);
    if (r.error === 'ambiguous') throw E.validation(`Which one did you mean?\n${r.options.slice(0, 6).map(o => `• ${o.name}`).join('\n')}\nUse the full name.`);
    throw E.validation(`I couldn't find a lead called “${r.query}”. Try \`find ${r.query}\` or \`add\`.`);
  }
  const whenText = at => W.formatWhen(at, clock.now());

  const H = {
    help() {
      return [say('*Nudge commands*\n' + Object.values(COMMANDS).map(u => `\`${u}\``).join('\n') + '\n\nDates understand things like _tomorrow 4pm_, _fri_, _in 2 hours_, _25 dec 11am_.\nOr just type _Priya called, wants blue_ and I save it as a note.')];
    },
    add(actorId, rest) {
      const tokens = rest.split(/\s+/).filter(Boolean);
      if (!tokens.length) throw E.validation('Try `add Priya Nair 99000 12345 12k diwali hampers`');
      let i = tokens.findIndex(t => /^\+?\d[\d-]*$/.test(t)), phone = null, nameT, after;
      if (i > 0) {
        let j = i, digits = 0; const parts = [];
        while (j < tokens.length && /^\+?\d[\d-]*$/.test(tokens[j]) && digits < 10) { digits += tokens[j].replace(/\D/g, '').length; parts.push(tokens[j]); j++; }
        if (digits >= 10) { phone = parts.join(' '); nameT = tokens.slice(0, i); after = tokens.slice(j); }
        else { nameT = tokens.slice(0, i); after = tokens.slice(i); }
      } else { const k = tokens.findIndex((t, x) => x > 0 && F.parseAmount(t) != null); nameT = k > 0 ? tokens.slice(0, k) : tokens; after = k > 0 ? tokens.slice(k) : []; }
      let value = null;
      if (after.length) {
        const two = after.length > 1 ? F.parseAmount(after[0] + after[1]) : null;
        if (two != null && /^(k|l|lakh|lakhs|lac|cr|crore)$/i.test(after[1])) { value = two; after = after.slice(2); }
        else if (F.parseAmount(after[0]) != null) { value = F.parseAmount(after[0]); after = after.slice(1); }
      }
      const res = services.addLead(actorId, { name: nameT.join(' '), phone, value, note: after.join(' '), source: 'WhatsApp command' });
      const c = res.contact;
      return [card('Lead added', [['Name', c.name], ['Phone', c.phone ? F.fmtPhone(c.phone) : '—'], ['Value', c.value ? fmt.money(c.value) : '—'], ['Stage', (cfg().stages.find(s => s.id === c.stage) || {}).label], ...(after.length ? [['Note', after.join(' ')]] : [])],
        { text: `Added *${c.name}*.${c.phone ? '' : ' Tip: add a phone so Nudge can match their messages.'}`, undoId: res.undoId, leadId: c.id })];
    },
    note(actorId, rest) {
      const { contact, rest: text } = lead(actorId, rest, 'note Kavya wants brass diyas');
      const res = services.addNote(actorId, { id: contact.id, text });
      return [card('Note saved', [['Lead', contact.name], ['Note', text]], { undoId: res.undoId, leadId: contact.id })];
    },
    remind(actorId, rest) {
      const { contact, rest: tail } = lead(actorId, rest, 'remind Kavya tomorrow 11am send photos');
      const c = cfg(), now = clock.now();
      let parsed = W.parseWhen(tail, now, { defaultHour: c.reminders.defaultHour }), assumed = false;
      if (!parsed) { parsed = { at: W.atTime(W.addDays(now, c.reminders.defaultOffsetDays), c.reminders.defaultHour), rest: tail }; assumed = true; }
      const res = services.scheduleReminder(actorId, { id: contact.id, at: parsed.at, text: parsed.rest });
      return [card('Follow-up set', [['Lead', contact.name], ['When', whenText(parsed.at)], ['What', res.reminder.text]],
        { undoId: res.undoId, leadId: contact.id, text: assumed ? `No time given, so I picked the default (${whenText(parsed.at)}).` : undefined })];
    },
    done(actorId, rest) {
      let rem;
      if (rest.trim()) {
        const { contact } = lead(actorId, rest, 'done Kavya');
        rem = services.followUps(actorId).overdue.concat(services.followUps(actorId).today, services.followUps(actorId).upcoming).find(r => r.contactId === contact.id)
          || services.leadDetail(actorId, { id: contact.id }).reminders.find(r => r.status === 'open');
        if (!rem) return [say(`${contact.name} has no open follow-ups. 🎉`)];
      } else {
        const fu = services.followUps(actorId, { mine: true });
        rem = fu.overdue[0] || fu.today[0];
        if (!rem) return [say('Nothing due right now. Name a lead: `done Kavya`.')];
      }
      const res = services.completeReminder(actorId, { rid: rem.id });
      return [card('Marked done', [['Lead', res.contact.name], ['Follow-up', rem.text]], { undoId: res.undoId, leadId: res.contact.id })];
    },
    move(actorId, rest) {
      const { contact, rest: tail } = lead(actorId, rest, 'move Sana quoted');
      const st = findStage(tail.replace(/^to\s+/i, ''));
      if (!st) return [say(`Move ${contact.name} to which stage? ${cfg().stages.map(s => `\`${s.label.toLowerCase()}\``).join(' · ')}`)];
      if (st.type === 'won') return H.won(actorId, contact.name);
      if (st.type === 'lost') return H.lost(actorId, contact.name);
      const res = services.moveStage(actorId, { id: contact.id, stage: st.id });
      return [card('Stage updated', [['Lead', contact.name], ['Stage', st.label]], { undoId: res.undoId, leadId: contact.id })];
    },
    won(actorId, rest) {
      const { contact, rest: tail } = lead(actorId, rest, 'won Arjun 22k');
      const value = tail.trim() ? F.parseAmount(tail.replace(/\s+/g, '')) : null;
      if (tail.trim() && value == null) throw E.validation(`“${tail}” isn't an amount. Try \`won ${contact.name.split(' ')[0]} 22k\`.`);
      const st = cfg().stages.find(s => s.type === 'won');
      const res = services.moveStage(actorId, { id: contact.id, stage: st.id, value });
      return [card('Deal won 🎉', [['Lead', contact.name], ['Value', fmt.money(res.contact.value)], ...(res.closedReminders ? [['Closed', `${res.closedReminders} follow-up${res.closedReminders > 1 ? 's' : ''}`]] : [])], { undoId: res.undoId, leadId: contact.id })];
    },
    lost(actorId, rest) {
      const { contact, rest: tail } = lead(actorId, rest, 'lost Nisha timing');
      const t = tail.trim().toLowerCase();
      const reason = !t ? 'Other' : (cfg().lostReasons.find(r => r.toLowerCase() === t) || cfg().lostReasons.find(r => r.toLowerCase().startsWith(t) || t.startsWith(r.toLowerCase())) || tail.trim());
      const st = cfg().stages.find(s => s.type === 'lost');
      const res = services.moveStage(actorId, { id: contact.id, stage: st.id, lostReason: reason });
      return [card('Marked lost', [['Lead', contact.name], ['Reason', reason]], { tone: 'mute', undoId: res.undoId, leadId: contact.id, text: t ? undefined : `Saved with reason “Other”. Next time: \`lost ${contact.name.split(' ')[0]} ${cfg().lostReasons[0].toLowerCase()}\`` })];
    },
    today(actorId) {
      const fu = services.followUps(actorId, { mine: true }), now = clock.now();
      const line = r => `• *${r.contactName}* — ${r.text} (${W.fmtTime(r.at)}${r.at <= now ? ', overdue' : ''})`;
      if (!fu.overdue.length && !fu.today.length) return [say(`Nothing due today. ${fu.upcoming.length ? `Next: *${fu.upcoming[0].contactName}* ${whenText(fu.upcoming[0].at)}.` : ''}`.trim())];
      return [say([fu.overdue.length ? `*Overdue (${fu.overdue.length})*\n${fu.overdue.slice(0, 8).map(r => `• *${r.contactName}* — ${r.text} (${whenText(r.at)})`).join('\n')}` : '', fu.today.length ? `*Today (${fu.today.length})*\n${fu.today.slice(0, 8).map(line).join('\n')}` : ''].filter(Boolean).join('\n\n') + '\n\nReply `done <name>` when finished.')];
    },
    list(actorId, rest) {
      const b = services.board(actorId, { limits: Object.fromEntries(cfg().stages.map(s => [s.id, 50])) });
      if (rest.trim()) {
        const st = findStage(rest);
        if (!st) return [say(`No stage called “${rest}”. Stages: ${cfg().stages.map(s => s.label).join(', ')}`)];
        const col = b.columns.find(x => x.stage.id === st.id);
        if (!col.total) return [say(`No leads in ${st.label}.`)];
        return [say(`*${st.label}* · ${col.total} · ${fmt.money(col.sum)}\n${col.items.slice(0, 15).map(c => `• ${c.name}${c.value ? ' — ' + fmt.moneyShort(c.value) : ''}`).join('\n')}`)];
      }
      return [say('*Pipeline*\n' + b.columns.map(col => `${col.stage.label}: ${col.total}${col.sum ? ' · ' + fmt.moneyShort(col.sum) : ''}`).join('\n') + '\n\nSee one stage: `list quoted`')];
    },
    find(actorId, rest) {
      if (!rest.trim()) throw E.validation('Try `find meera` or `find 98200`.');
      const hits = services.leads(actorId, { q: rest.trim() }).slice(0, 8);
      if (!hits.length) return [say(`No leads match “${rest.trim()}”.`)];
      return [say(hits.map(c => `• *${c.name}* · ${c.stageLabel}${c.value ? ' · ' + fmt.moneyShort(c.value) : ''}${c.next ? `\n   next: ${whenText(c.next.at)}` : ''}`).join('\n'), { leadIds: hits.map(h => h.id) })];
    },
    undo(actorId) {
      const r = services.undo(actorId, {});
      return [say(`↩︎ Undid ${r.label}.`)];
    },
  };

  /** handle(actorId, text) → [{ text?, card?, undoId?, leadId? }] — never throws NudgeErrors. */
  function handle(actorId, text) {
    const clean = String(text || '').trim();
    if (!clean) return [];
    const [first, ...rest] = clean.split(/\s+/);
    let cmd = first.toLowerCase().replace(/^\//, '');
    cmd = ALIASES[cmd] || cmd;
    try {
      if (!H[cmd]) {
        if (/^(hi|hello|hey|namaste)\b/i.test(clean)) return [say('Hi! Send `help` to see what I can do, or `today` for your follow-ups.')];
        const guess = closestCommand(cmd);
        // No command word, but it starts with a known lead: "Priya called, wants blue" is a note.
        const named = resolveLead(clean, services.directory());
        if (named.contact && named.rest) return H.note(actorId, clean);
        return [say(guess ? `I don't know “${first}”. Did you mean \`${guess}\`?` : `I don't know “${first}”. Send \`help\` for the list of commands.`, { error: true, suggest: guess ? clean.replace(first, guess) : null })];
      }
      return H[cmd](actorId, rest.join(' '));
    } catch (err) {
      if (E.isNudgeError(err)) return [say(err.message, { error: true })];
      throw err;
    }
  }
  return { handle, COMMANDS };
}
export default { createBot, resolveLead, closestCommand, COMMANDS };
