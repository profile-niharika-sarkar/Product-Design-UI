import { Hono } from 'hono';
import { APPLICATION_STATUSES, isUuid } from '@resumeiq/shared';
import { badRequest, notFound } from '../lib/errors.js';
import { httpUrl, oneOf, readJson, text, uuidParam } from '../lib/validate.js';

export const applications = new Hono();
const SELECT = '*,tailored_resumes(name,ats_score)';

const present = (a) => ({
  id: a.id, company: a.company, jobTitle: a.job_title, url: a.url, status: a.status, appliedOn: a.applied_on, notes: a.notes,
  jobDescriptionId: a.job_description_id, resumeId: a.resume_id, resumeName: a.tailored_resumes?.name ?? null,
  atsScore: a.tailored_resumes?.ats_score ?? null, createdAt: a.created_at, updatedAt: a.updated_at,
});

function patchFrom(body) {
  const p = {};
  if (body.company !== undefined) p.company = text(body.company, 'Company');
  if (body.jobTitle !== undefined) p.job_title = text(body.jobTitle, 'Job title', { min: 1 });
  if (body.url !== undefined) p.url = httpUrl(body.url);
  if (body.status !== undefined) p.status = oneOf(body.status, APPLICATION_STATUSES, 'Status');
  if (body.notes !== undefined) p.notes = text(body.notes, 'Notes', { max: 4000, multiline: true });
  if (body.appliedOn !== undefined) {
    if (body.appliedOn && !/^\d{4}-\d{2}-\d{2}$/.test(body.appliedOn)) throw badRequest('Enter a valid date.');
    p.applied_on = body.appliedOn || null;
  }
  if (body.resumeId !== undefined) {
    if (body.resumeId && !isUuid(body.resumeId)) throw badRequest('That resume is not valid.');
    p.resume_id = body.resumeId || null;
  }
  return p;
}

applications.get('/dashboard', async (c) => {
  const db = c.get('db');
  const [stats, apps, resumes, jobs, versions] = await Promise.all([
    db.rpc('dashboard_stats'),
    db.select(`applications?select=${SELECT}&order=created_at.desc&limit=10`),
    db.select('tailored_resumes?select=id,name,target_company,ats_score,updated_at&order=updated_at.desc&limit=5'),
    db.select('job_descriptions?select=id,job_title,company,created_at&order=created_at.desc&limit=5'),
    db.select('resume_versions?select=id,resume_id,version_number,label,created_at,tailored_resumes(name)&order=created_at.desc&limit=5'),
  ]);
  return c.json({
    stats,
    applications: apps.map(present),
    resumes: resumes.map((r) => ({ id: r.id, name: r.name, company: r.target_company, atsScore: r.ats_score, updatedAt: r.updated_at })),
    jobs: jobs.map((j) => ({ id: j.id, jobTitle: j.job_title, company: j.company, createdAt: j.created_at })),
    versions: versions.map((v) => ({ id: v.id, resumeId: v.resume_id, number: v.version_number, label: v.label, resumeName: v.tailored_resumes?.name ?? '', createdAt: v.created_at })),
  });
});

applications.get('/applications', async (c) => {
  const rows = await c.get('db').select(`applications?select=${SELECT}&order=created_at.desc&limit=500`);
  return c.json({ applications: rows.map(present) });
});
applications.post('/applications', async (c) => {
  const p = patchFrom(await readJson(c));
  if (!p.job_title) throw badRequest('Job title is required.');
  return c.json(present(await c.get('db').insert('applications', p, SELECT)), 201);
});
applications.patch('/applications/:id', async (c) => {
  const p = patchFrom(await readJson(c));
  if (!Object.keys(p).length) throw badRequest('There is nothing to change.');
  const row = await c.get('db').update('applications', `id=eq.${uuidParam(c)}`, p, SELECT);
  if (!row) throw notFound('That application');
  return c.json(present(row));
});
applications.delete('/applications/:id', async (c) => {
  if (!await c.get('db').remove('applications', uuidParam(c))) throw notFound('That application');
  return c.body(null, 204);
});
