// Admin CLI.
//   node src/server/cli.js user add <phone> <name> [owner|member]
//   node src/server/cli.js user password <phone> <password>
//   node src/server/cli.js user role <phone> <owner|member>
//   node src/server/cli.js user list
//   node src/server/cli.js seed-demo        (only into an empty database)
import fs from 'node:fs';
import path from 'node:path';
import { createApp, ROOT } from './server.js';
import { normPhone } from '../core/format.js';
import { seedDemo, DEMO_TEAM, DEMO_PASSWORD, DEMO_CONFIG } from '../../seed/demo.js';

const [cmd, sub, ...rest] = process.argv.slice(2);
if (!process.env.DB_FILE) fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
const app = createApp(process.env);
const { store, services } = app;
const phoneArg = (p) => normPhone(services.config(), p) || (console.error('Bad phone number:', p), process.exit(1));

try {
  if (cmd === 'user' && sub === 'add') {
    const [p, name, role = 'member'] = rest;
    const phone = phoneArg(p);
    if (store.teamMember(phone)) throw new Error('Already on the team.');
    store.addTeam(phone, name || 'Teammate', Date.now(), role === 'owner' ? 'owner' : 'member');
    console.log(`Added ${name} (${role}).`);
  } else if (cmd === 'user' && sub === 'password') {
    const [p, pw] = rest;
    const phone = phoneArg(p);
    if (!store.teamMember(phone)) throw new Error('Not on the team. Add them first.');
    app.auth.setPassword(phone, pw);
    console.log('Password set. Existing sessions were signed out.');
  } else if (cmd === 'user' && sub === 'role') {
    const [p, role] = rest;
    store.setRole(phoneArg(p), role === 'owner' ? 'owner' : 'member');
    console.log('Role updated.');
  } else if (cmd === 'user' && sub === 'list') {
    for (const t of store.team()) console.log(`${t.phone}\t${t.role}\t${t.name}\t${store.passwordHash(t.phone) ? 'can sign in' : 'no password'}`);
  } else if (cmd === 'seed-demo') {
    if (store.allContacts().length) { console.log('Database already has leads; leaving it alone.'); }
    else {
      services.updateConfig({ role: 'owner', phone: 'cli', name: 'cli' }, DEMO_CONFIG);
      await seedDemo({ store, bot: app.bot, scheduler: app.scheduler, clock: app.clock, offsetMin: services.config().business.tzOffsetMin, send: (to, t, k) => app.wa.send(to, t, k) });
      for (const t of DEMO_TEAM) if (!store.passwordHash(t.phone)) app.auth.setPassword(t.phone, DEMO_PASSWORD);
      console.log(`Seeded ${store.allContacts().length} demo leads. Sign in as ${DEMO_TEAM.map((t) => `${t.name} (${t.phone})`).join(' or ')} with password "${DEMO_PASSWORD}".`);
    }
  } else {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 7).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  store.close?.();
}
