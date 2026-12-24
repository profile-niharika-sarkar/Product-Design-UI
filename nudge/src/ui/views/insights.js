/* ui/views/insights */

import D from '../dom.js';

export default {
  mount(el, ctx) {
    const { esc } = D;
    return ctx.bind(s => ({ v: s.version, m: s.minute, a: s.actorId }), ({ a }) => ctx.api.call('insights', { actorId: a }), i => {
      if (!i) return;
      const f = ctx.fmt;
      const bars = (rows, max, tone = '') => `<div class="bars">${rows.map(r => `<div class="bar"><span>${esc(r.label)}</span><div class="tr" role="img" aria-label="${esc(r.label)}: ${esc(r.v)}"><div class="fl ${r.tone || tone}" style="width:${max ? Math.max(2, 100 * r.n / max) : 0}%"></div></div><span class="v num">${esc(r.v)}</span></div>`).join('')}</div>`;
      const open = i.funnel.filter(s => s.type === 'open');
      const maxV = Math.max(1, ...i.funnel.map(s => s.value));
      el.innerHTML = `<div class="ins">
        <div class="box wide"><h3>Last 30 days</h3><div class="stats">
          <div class="stat"><b class="num">${i.winRate == null ? '—' : f.pct(i.winRate)}</b><span>Win rate (${i.won30.count} won · ${i.lost30.count} lost)</span></div>
          <div class="stat"><b class="num">${f.moneyShort(i.won30.value)}</b><span>Revenue won</span></div>
          <div class="stat"><b class="num">${i.avgDeal ? f.moneyShort(i.avgDeal) : '—'}</b><span>Average won deal</span></div>
          <div class="stat"><b class="num">${i.avgDaysToWin == null ? '—' : i.avgDaysToWin.toFixed(1) + ' d'}</b><span>Average days to win</span></div></div></div>
        <div class="box"><h3>Pipeline by stage · value</h3>${bars(i.funnel.map(s => ({ label: s.label, n: s.value, v: `${f.moneyShort(s.value)} · ${s.count}`, tone: s.type === 'lost' ? 'mute' : '' })), maxV)}</div>
        <div class="box"><h3>Open leads by stage · count</h3>${bars(open.map(s => ({ label: s.label, n: s.count, v: `${s.count} lead${s.count === 1 ? '' : 's'}` })), Math.max(1, ...open.map(s => s.count)))}</div>
        <div class="box"><h3>Why deals were lost</h3>${i.lostReasons.length ? bars(i.lostReasons.map(r => ({ label: r.reason, n: r.count, v: String(r.count) })), Math.max(...i.lostReasons.map(r => r.count)), 'red') : '<p class="muted" style="font-size:13px">No lost deals yet.</p>'}</div>
        <div class="box"><h3>Where leads came from</h3>${bars(i.sources.map(r => ({ label: r.source, n: r.count, v: String(r.count) })), Math.max(1, ...i.sources.map(r => r.count)))}</div>
        <div class="box"><h3>Conversion funnel · share of all leads</h3>${i.total ? bars(i.conversion.map(r => ({ label: r.label, n: r.count, v: `${f.pct(r.rate)} · ${r.count}` })), i.total) : '<p class="muted">No leads yet.</p>'}</div>
        <div class="box"><h3>New leads · last 8 weeks</h3>${bars(i.weekly.map(w => ({ label: 'From ' + new Date(w.from).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), n: w.count, v: String(w.count) })), Math.max(1, ...i.weekly.map(w => w.count)))}</div>
        <div class="box"><h3>Revenue won · last 6 months</h3>${bars(i.revenue.map(r => ({ label: new Date(r.month + '-15').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }), n: r.value, v: f.moneyShort(r.value) })), Math.max(1, ...i.revenue.map(r => r.value)))}</div>
        <div class="box"><h3>Website visits</h3><p class="muted">Not tracked yet, so there is no number to show.</p></div>
        <div class="box wide"><h3>Team</h3><table class="t"><thead><tr><th>Person</th><th class="r">Open leads</th><th class="r">Open value</th><th class="r">Won value</th><th class="r">Overdue</th></tr></thead>
          <tbody>${i.people.map(p => `<tr><td>${esc(p.name)} <span class="tag">${p.role === 'owner' ? 'Owner' : 'Member'}</span></td><td class="r num">${p.open}</td><td class="r num">${f.money(p.pipeline)}</td><td class="r num">${f.money(p.won)}</td><td class="r num" style="${p.overdue ? 'color:var(--red);font-weight:600' : ''}">${p.overdue}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
    });
  },
};
