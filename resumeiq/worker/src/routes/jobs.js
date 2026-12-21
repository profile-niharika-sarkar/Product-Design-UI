import { Hono } from 'hono';
import { identifyMatchingSkills, normalizeAnalysis } from '@resumeiq/shared';
import { analyseJobDescription } from '../ai/index.js';
import { withAi } from '../lib/ai.js';
import { notFound } from '../lib/errors.js';
import { loadMaster } from '../lib/records.js';
import { jobInput, readJson, uuidParam } from '../lib/validate.js';

export const jobs = new Hono();

const present = (j) => ({
  id: j.id, jobTitle: j.job_title, company: j.company, url: j.url, description: j.description,
  analysis: j.analysis ? normalizeAnalysis(j.analysis) : null, createdAt: j.created_at,
});
const toRow = (j) => ({ job_title: j.jobTitle, company: j.company, url: j.url, description: j.description, analysis: j.analysis });

jobs.post('/job/analyze', async (c) => {
  const job = jobInput(await readJson(c));
  const db = c.get('db');
  const { analysis } = await withAi(c, 'analyse_job', () => analyseJobDescription(c.env, job));
  const master = await loadMaster(db);
  return c.json({ analysis, match: master ? identifyMatchingSkills(master.resume, analysis) : null });
});

jobs.get('/jobs', async (c) => {
  const rows = await c.get('db').select('job_descriptions?select=id,job_title,company,url,analysis,created_at&order=created_at.desc&limit=200');
  return c.json({ jobs: rows.map(present) });
});

// Saving a job also starts an application record, so it shows up in tracking.
jobs.post('/jobs', async (c) => {
  const db = c.get('db');
  const job = jobInput(await readJson(c), { withAnalysis: true });
  const row = await db.insert('job_descriptions', toRow(job));
  await db.insert('applications', { job_description_id: row.id, company: job.company, job_title: job.jobTitle, url: job.url }, 'id');
  return c.json(present(row), 201);
});

jobs.get('/jobs/:id', async (c) => {
  const db = c.get('db');
  const [row, master] = await Promise.all([db.one(`job_descriptions?id=eq.${uuidParam(c)}&select=*`), loadMaster(db)]);
  if (!row) throw notFound('That job description');
  const job = present(row);
  return c.json({ ...job, match: master && job.analysis ? identifyMatchingSkills(master.resume, job.analysis) : null });
});

jobs.put('/jobs/:id', async (c) => {
  const row = await c.get('db').update('job_descriptions', `id=eq.${uuidParam(c)}`, toRow(jobInput(await readJson(c), { withAnalysis: true })));
  if (!row) throw notFound('That job description');
  return c.json(present(row));
});

jobs.delete('/jobs/:id', async (c) => {
  if (!await c.get('db').remove('job_descriptions', uuidParam(c))) throw notFound('That job description');
  return c.body(null, 204);
});
