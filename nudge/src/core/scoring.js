// Lead priority (0–100) with the reasons behind it. Pure function of a lead row, the clock and config.
import { stageOf } from './config.js';

const DAY = 864e5;

// lead: { stage, last_touch, source, next_due } (next_due = earliest open follow-up, or null)
export function scoreLead(config, lead, now) {
  const st = stageOf(config, lead.stage);
  if (!st?.open) return null;
  const w = config.scoring;
  let n = st.score ?? 40;
  const why = [`${st.label} stage`];
  const days = (now - lead.last_touch) / DAY;
  if (days < 1) { n += w.active24h; why.push('active in the last 24 h'); }
  else if (days < 3) { n += w.active3d; why.push(`last touched ${Math.floor(days)}d ago`); }
  else { n -= Math.min(w.quietMax, Math.round(days * w.quietPerDay)); why.push(`quiet for ${Math.floor(days)} days`); }
  if (lead.next_due != null) {
    if (lead.next_due < now) { n += w.overdue; why.push('follow-up overdue'); }
    else if (lead.next_due - now < DAY) { n += w.dueSoon; why.push('follow-up due within a day'); }
    else { n += w.scheduled; why.push('follow-up scheduled'); }
  } else { n -= w.noFollowUp; why.push('no follow-up set'); }
  if (lead.source === 'whatsapp') { n += w.inbound; why.push('reached out themselves'); }
  n = Math.max(0, Math.min(100, Math.round(n)));
  const label = n >= w.hot ? 'Hot' : n >= w.warm ? 'Warm' : 'Cool';
  return { n, label, why };
}
