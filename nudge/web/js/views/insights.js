import { $, esc, morph } from '../lib/dom.js';

export function mountInsights(ctx) {
  const { st, f } = ctx;
  const view = $('#view'), active = () => st.get().tab === 'insights';
  st.select((s) => ({ tab: s.tab, d: s.data.insights }), ({ d }) => {
    if (!active() || !d) return;
    const closed = d.won + d.lost, maxS = Math.max(1, ...d.byStage.map((x) => x.n));
    const src = ['whatsapp', 'team'].map((k) => d.bySource.find((x) => x.source === k) || { source: k, n: 0, won: 0, value: 0 });
    const lostTotal = d.lostReasons.reduce((a, r) => a + r.n, 0);
    morph(view, `<div class="grid2">
      <div class="panel"><h3>Win rate</h3><div class="big">${d.winRate == null ? '—' : d.winRate + '%'}</div><p class="muted" style="margin:4px 0 0">${closed ? `${d.won} won of ${closed} closed deals · average won deal ${esc(f.money(d.avgWon))}` : 'No deals closed yet.'}</p></div>
      <div class="panel"><h3>Leads by stage</h3><div class="hb">${d.byStage.map((x) => `<span>${esc(x.label)}</span><span class="tr"><span class="fl ${x.stage === 'lost' ? 'l' : ''}" style="display:block;width:${(x.n / maxS) * 100}%"></span></span><b>${x.n}</b>`).join('')}</div></div>
      <div class="panel"><h3>Where leads come from</h3><div class="scroll"><table><thead><tr><th>Source</th><th class="n">Leads</th><th class="n">Won</th><th class="n">Value</th></tr></thead><tbody>${src.map((x) => `<tr><td>${x.source === 'whatsapp' ? 'Messaged on WhatsApp' : 'Added by team'}</td><td class="n">${x.n}</td><td class="n">${x.won}</td><td class="n">${esc(f.money(x.value))}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="panel"><h3>Why deals were lost</h3>${d.lostReasons.length ? `<div class="hb">${d.lostReasons.map((r) => `<span>${esc(r.reason)}</span><span class="tr"><span class="fl l" style="display:block;width:${(r.n / lostTotal) * 100}%"></span></span><b>${r.n}</b>`).join('')}</div>` : '<div class="empty">No lost deals yet.</div>'}</div>
      <div class="panel" style="grid-column:1/-1"><h3>Team</h3><div class="scroll"><table><thead><tr><th>Person</th><th class="n">Open leads</th><th class="n">Won</th><th class="n">Won value</th><th class="n">Follow-ups</th><th class="n">Overdue</th></tr></thead><tbody>${d.team.map((t) => `<tr><td>${esc(t.name)}</td><td class="n">${t.open}</td><td class="n">${t.won}</td><td class="n">${esc(f.money(t.value))}</td><td class="n">${t.followUps}</td><td class="n">${t.overdue ? `<span class="tag late">${t.overdue}</span>` : '0'}</td></tr>`).join('')}</tbody></table></div></div></div>`);
  });
}
