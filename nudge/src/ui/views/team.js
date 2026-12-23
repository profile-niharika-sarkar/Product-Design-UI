/* ui/views/team · people, invite link and WhatsApp status (signed-in app only) */

import D from '../dom.js';
import F from '../../core/format.js';
import Dlg from './dialogs.js';

const { esc } = D;
const refresh = async ctx => ctx.state.set({ team: await ctx.api.call('team') });

function profile(ctx, person) {
  const owner = ctx.actor().role === 'owner';
  return D.dialog({
    title: person.id === ctx.actor().id ? 'Your profile' : person.name,
    body: `<label class="f"><span>Name</span><input name="name" value="${esc(person.name)}" maxlength="80" required></label>
      <label class="f"><span>WhatsApp number</span><input name="phone" inputmode="tel" value="${esc(F.fmtPhone(person.phone))}" placeholder="98765 43210"></label><p class="hint">Messages from this number are read as commands, and reminders go to it.</p>
      ${owner ? `<label class="f"><span>Role</span><select name="role"><option value="owner" ${person.role === 'owner' ? 'selected' : ''}>Owner</option><option value="member" ${person.role === 'member' ? 'selected' : ''}>Sales member</option></select></label>` : ''}`,
    actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Save', value: 'ok', primary: true }],
    onSubmit: async form => {
      D.clearAllInvalid(form);
      try { await ctx.api.request('PATCH', '/api/team/' + person.id, Object.fromEntries(new FormData(form))); await refresh(ctx); D.toast('Saved'); return true; }
      catch (e) { D.markInvalid(form.elements[(e.details || {}).field] || form.elements.name, e.message); return false; }
    },
  });
}

async function open(ctx) {
  const me = ctx.actor(), owner = me.role === 'owner', wa = ctx.account.whatsapp;
  let code = null;
  if (owner) { try { code = (await ctx.api.request('GET', '/api/team/invite')).code; } catch (e) { D.toast(e.message, { tone: 'error' }); return; } }
  const link = c => `${location.origin}/app?join=${c}`;
  const pick = await D.dialog({
    title: 'Team', wide: true, actions: [{ label: 'Close', value: 'cancel' }],
    body: `<div class="fs">${ctx.state.get().team.map(t => `<div class="team-row"><div><b>${esc(t.name)}</b>${t.id === me.id ? ' <span class="faint">(you)</span>' : ''}<small>${t.role === 'owner' ? 'Owner' : 'Sales member'} · ${esc(t.phone ? F.fmtPhone(t.phone) : 'no WhatsApp number')}</small></div>
        ${owner || t.id === me.id ? `<button type="button" class="btn sm" data-edit="${esc(t.id)}">Edit</button><button type="button" class="btn sm ghost" data-out="${esc(t.id)}">${t.id === me.id ? 'Leave' : 'Remove'}</button>` : ''}</div>`).join('')}</div>
      ${owner ? `<div class="fs"><h3>Invite people</h3><p>Anyone with this link can join as a sales member.</p><div class="copy"><input id="invite" readonly value="${esc(link(code))}" aria-label="Invite link"><button type="button" class="btn" data-copy>Copy</button><button type="button" class="btn ghost" data-rotate>New link</button></div></div>
      <div class="fs"><h3>WhatsApp</h3><p>${wa ? 'Connected. Messages to your business number arrive here, and Nudge replies on WhatsApp.' : 'Not connected yet. Nudge records what it would send. To go live, follow “Connect WhatsApp” in the README; you’ll need this workspace ID:'}</p>${wa ? '' : `<code>${esc(ctx.account.workspaceId)}</code>`}</div>` : ''}`,
    onOpen: (dlg, finish) => {
      const inp = D.$('#invite', dlg);
      D.on(dlg, 'click', '[data-edit]', (e, b) => finish({ edit: b.dataset.edit }));
      D.on(dlg, 'click', '[data-out]', (e, b) => finish({ out: b.dataset.out }));
      D.on(dlg, 'click', '[data-copy]', async () => { try { await navigator.clipboard.writeText(inp.value); D.toast('Invite link copied'); } catch { inp.select(); D.toast('Press Ctrl+C to copy'); } });
      D.on(dlg, 'click', '[data-rotate]', async () => { try { inp.value = link((await ctx.api.request('POST', '/api/team/invite', {})).code); D.toast('New link ready. The old one no longer works.'); } catch (e) { D.toast(e.message, { tone: 'error' }); } });
    },
  });
  if (!pick) return;
  const person = ctx.state.get().team.find(t => t.id === (pick.edit || pick.out));
  if (!person) return;
  if (pick.edit) { await profile(ctx, person); return; }
  const self = person.id === me.id;
  if (!(await Dlg.confirm({ title: self ? 'Leave this workspace?' : `Remove ${person.name}?`, body: `${self ? 'You lose access right away, and your' : 'They lose access right away, and their'} leads and follow-ups pass to ${self ? 'an owner' : 'you'}.`, ok: self ? 'Leave' : 'Remove', danger: true }))) return;
  try { await ctx.api.request('DELETE', '/api/team/' + person.id); if (self) return location.assign('/app'); await refresh(ctx); D.toast(`Removed ${person.name}`); }
  catch (e) { D.toast(e.message, { tone: 'error' }); }
}
export default { open, profile };
