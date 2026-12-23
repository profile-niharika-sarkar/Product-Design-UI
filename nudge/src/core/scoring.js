/* core/scoring · lead priority */

import W from './when.js';

/** Weighted 0–100 priority. Components are each normalised to 0..1. */
function scoreLead(c, { now, config, openReminders = [] }) {
  const stage = config.stages.find(s => s.id === c.stage);
  const quietDays = Math.max(0, (now - (c.lastTouchAt || c.createdAt)) / W.DAY);
  if (!stage || stage.type !== 'open') return { score: 0, tier: 'closed', cold: false, quietDays, reasons: [], parts: {} };
  const w = config.scoring, open = config.stages.filter(s => s.type === 'open');
  const parts = {
    value: Math.min(1, (c.value || 0) / (w.valueCap || 1)),
    recency: Math.max(0, 1 - quietDays / (config.coldDays * 2)),
    stage: open.length > 1 ? open.findIndex(s => s.id === c.stage) / (open.length - 1) : 0,
    urgency: openReminders.some(r => r.at <= now) ? 1 : openReminders.some(r => W.daysBetween(now, r.at) === 0) ? 0.6 : 0,
  };
  const total = (w.value + w.recency + w.stage + w.urgency) || 1;
  const score = Math.round(100 * (w.value * parts.value + w.recency * parts.recency + w.stage * parts.stage + w.urgency * parts.urgency) / total);
  const cold = quietDays >= config.coldDays;
  const reasons = [];
  if (parts.urgency === 1) reasons.push('Overdue follow-up');
  else if (parts.urgency > 0) reasons.push('Follow-up due today');
  if (parts.value >= 0.5) reasons.push('High value');
  if (parts.stage >= 0.66) reasons.push('Late stage');
  if (quietDays < 1) reasons.push('Active today');
  else if (cold) reasons.push(`Quiet for ${Math.floor(quietDays)} days`);
  return { score, tier: score >= 60 ? 'hot' : score >= 35 ? 'warm' : 'cold', cold, quietDays, reasons, parts };
}
export default { scoreLead };
