/** The signed-in app: checks the session, then shows sign-in, workspace setup or the CRM. */
import './fonts.js';
import './styles/crm.css';
import './styles/app.css';
import Remote from './ui/adapters/remote.js';
import App from './ui/app.js';
import Gate from './ui/views/gate.js';

let started = false;
const api = Remote.createRemoteAdapter({ onSignedOut: () => { if (started) location.reload(); } });
const theme = (() => { try { return JSON.parse(localStorage.getItem('nudge.app.ui') || '{}').theme; } catch { return null; } })();
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;

async function show() {
  let s;
  try { s = await Gate.fromEmailLink(api) || await api.session(); }
  catch (e) { return Gate.problem(e.message, show); }
  if (s.recovery) return Gate.newPassword(api, show);
  if (s.linkError) return Gate.signIn(api, show, { notice: s.linkError });
  if (!s.configured) return Gate.setup(s.missing);
  if (!s.user) return Gate.signIn(api, show);
  if (!s.workspace) return Gate.createOrJoin(api, s.user, show);
  s = await api.init();
  document.getElementById('gate').remove();
  document.getElementById('shell').hidden = false;
  started = true;
  const signOut = async () => { started = false; await api.request('POST', '/api/auth/sign-out', {}).catch(() => {}); location.assign('/app'); };
  await App.start({ api, session: s, account: { email: s.user.email, workspaceId: s.workspace.id, whatsapp: s.whatsapp, signOut } });
}
show();
