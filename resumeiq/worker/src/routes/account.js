import { Hono } from 'hono';
import { CAREER_PROFILES, TEMPLATES } from '@resumeiq/shared';
import { aiConfigured } from '../ai/client.js';
import { badRequest, notFound } from '../lib/errors.js';
import { oneOf, readJson, text } from '../lib/validate.js';

export const account = new Hono();
const BUCKETS = ['master-resumes', 'generated-resumes', 'exported-documents'];

const present = (p, user) => ({ id: p.id, email: user.email, fullName: p.full_name, defaultCareerProfile: p.default_career_profile, defaultTemplate: p.default_template });

account.get('/profile', async (c) => {
  const db = c.get('db');
  const since = encodeURIComponent(new Date(Date.now() - 86_400_000).toISOString());
  const [p, usage] = await Promise.all([db.one('profiles?select=*'), db.select(`ai_usage?select=input_tokens,output_tokens&created_at=gt.${since}`)]);
  if (!p) throw notFound('Your profile');
  return c.json({
    ...present(p, c.get('user')),
    ai: {
      configured: aiConfigured(c.env), usedToday: usage.length, dailyLimit: Number(c.env.AI_DAILY_LIMIT) || 15,
      tokensToday: usage.reduce((s, u) => s + u.input_tokens + u.output_tokens, 0),
    },
  });
});

account.put('/profile', async (c) => {
  const b = await readJson(c);
  const row = await c.get('db').update('profiles', `id=eq.${c.get('user').id}`, {
    full_name: text(b.fullName, 'Name'),
    default_career_profile: oneOf(b.defaultCareerProfile, CAREER_PROFILES.map((p) => p.id), 'Career profile'),
    default_template: oneOf(b.defaultTemplate, Object.keys(TEMPLATES), 'Template'),
  });
  if (!row) throw notFound('Your profile');
  return c.json(present(row, c.get('user')));
});

account.get('/files', async (c) => {
  const db = c.get('db');
  const [lists, resumes, master] = await Promise.all([
    Promise.all(BUCKETS.map((b) => db.listFiles(b))),
    db.select('tailored_resumes?select=id,name'),
    db.one('master_resumes?select=source_file_path,source_file_name'),
  ]);
  const names = new Map(resumes.map((r) => [r.id, r.name]));
  const label = (n) => {
    const [base, ext] = n.split('.');
    if (n === master?.source_file_path) return master.source_file_name;
    if (base === 'master-resume') return `Master resume.${ext}`;
    const id = base.replace(/^ats-/, '');
    return names.has(id) ? `${base.startsWith('ats-') ? 'ATS report: ' : ''}${names.get(id)}.${ext}` : `Uploaded file.${ext}`;
  };
  return c.json({
    files: lists.flatMap((files, i) => files.map((f) => ({ bucket: BUCKETS[i], name: f.name, label: label(f.name), size: f.metadata?.size ?? 0, updatedAt: f.updated_at }))),
  });
});

function fileParams(c) {
  const bucket = oneOf(c.req.param('bucket'), BUCKETS, 'Storage area');
  const name = c.req.param('name');
  if (!/^[a-z0-9-]{1,60}\.(pdf|docx|txt)$/.test(name)) throw badRequest('That file name is not valid.');
  return [bucket, name];
}
// Files are streamed through the API with the user's token. No public or shareable URL ever exists.
account.get('/files/:bucket/:name', async (c) => {
  const res = await c.get('db').getFile(...fileParams(c));
  return c.body(res.body, 200, { 'Content-Type': res.headers.get('Content-Type') ?? 'application/octet-stream', 'Content-Disposition': 'attachment' });
});
account.delete('/files/:bucket/:name', async (c) => {
  const [bucket, name] = fileParams(c);
  await c.get('db').deleteFiles(bucket, [name]);
  return c.body(null, 204);
});

account.delete('/account', async (c) => {
  const b = await readJson(c);
  if (b.confirm !== 'DELETE') throw badRequest('Type DELETE to confirm.');
  const db = c.get('db');
  // Files first: once the login is gone, nobody would have permission to remove them.
  for (const bucket of BUCKETS) await db.deleteFiles(bucket, (await db.listFiles(bucket)).map((f) => f.name));
  await db.rpc('delete_own_account');
  return c.body(null, 204);
});
