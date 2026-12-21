import { Hono } from 'hono';
import {
  CAREER_PROFILES, isUuid, normalizeAnalysis, normalizeResume, TEMPLATES, templateSectionOrder,
} from '@resumeiq/shared';
import {
  analyseJobDescription, calculateATSCompatibility, generateTailoredResume, improveResumeSection, validateResumeContent,
} from '../ai/index.js';
import { withAi } from '../lib/ai.js';
import { ApiError, badRequest, notFound } from '../lib/errors.js';
import { loadMaster, loadResume, requireMaster } from '../lib/records.js';
import { confirmedSkills, jobInput, oneOf, readJson, text, uuidParam } from '../lib/validate.js';

export const resumes = new Hono();

const profileIds = CAREER_PROFILES.map((p) => p.id);
const templateIds = Object.keys(TEMPLATES);
const LIST = 'id,name,target_company,target_title,template,career_profile,ats_score,job_description_id,created_at,updated_at';

const summary = (r) => ({
  id: r.id, name: r.name, targetCompany: r.target_company, targetTitle: r.target_title, template: r.template,
  careerProfile: r.career_profile, atsScore: r.ats_score, jobDescriptionId: r.job_description_id, createdAt: r.created_at, updatedAt: r.updated_at,
});
const full = (r) => ({
  ...summary(r), content: normalizeResume(r.content), revision: r.revision, confirmedSkills: r.confirmed_skills,
  job: { ...r.job_snapshot, analysis: normalizeAnalysis(r.job_snapshot.analysis) },
});
const version = (v) => ({ id: v.id, resumeId: v.resume_id, number: v.version_number, label: v.label, template: v.template, atsScore: v.ats_score, createdAt: v.created_at });

// Produces a draft for review. Nothing is saved until the user approves it.
resumes.post('/resume/generate', async (c) => {
  const body = await readJson(c);
  const job = jobInput(body.job ?? {}, { withAnalysis: true });
  const careerProfile = oneOf(body.careerProfile ?? 'general', profileIds, 'Career profile');
  const template = oneOf(body.template ?? 'classic', templateIds, 'Template');
  const confirmed = confirmedSkills(body.confirmedSkills);
  const master = await requireMaster(c.get('db'));
  if (!master.experiences.length && !master.projects.length) {
    throw new ApiError(409, 'empty_master_resume', 'Add at least one role or project to your master resume first.');
  }
  const analysis = job.analysis ?? (await withAi(c, 'analyse_job', () => analyseJobDescription(c.env, job))).analysis;
  const { resume, review, omitted, skills } = await withAi(c, 'generate_resume', () =>
    generateTailoredResume(c.env, { master, job, analysis, careerProfile, confirmed }));
  resume.sectionOrder = templateSectionOrder(template, resume.sectionOrder);
  return c.json({ draft: resume, review, omitted, skills, analysis, ats: calculateATSCompatibility(resume, analysis, { master }) });
});

resumes.post('/resume/ats-score', async (c) => {
  const body = await readJson(c);
  const db = c.get('db');
  if (!isUuid(body.resumeId)) throw badRequest('Choose a resume to analyse.');
  const [r, master] = await Promise.all([loadResume(db, body.resumeId), loadMaster(db)]);
  const ats = calculateATSCompatibility(r.content, r.job_snapshot.analysis, { master: master?.resume });
  const row = await db.insert('ats_analyses', { resume_id: r.id, overall_score: ats.overall, result: ats }, 'id,created_at');
  await db.update('tailored_resumes', `id=eq.${r.id}`, { ats_score: ats.overall }, 'id');
  return c.json({ ats, analysedAt: row.created_at, factCheck: master ? validateResumeContent(r.content, master.resume, { confirmed: r.confirmed_skills }) : [] });
});

resumes.get('/resume/:id/analyses', async (c) => {
  const rows = await c.get('db').select(`ats_analyses?resume_id=eq.${uuidParam(c)}&select=id,overall_score,created_at&order=created_at.desc&limit=20`);
  return c.json({ analyses: rows.map((a) => ({ id: a.id, score: a.overall_score, createdAt: a.created_at })) });
});

resumes.get('/resumes', async (c) => {
  const rows = await c.get('db').select(`tailored_resumes?select=${LIST}&order=updated_at.desc&limit=200`);
  return c.json({ resumes: rows.map(summary) });
});

resumes.post('/resumes', async (c) => {
  const body = await readJson(c);
  const db = c.get('db');
  const job = jobInput(body.job ?? {}, { withAnalysis: true });
  const template = oneOf(body.template, templateIds, 'Template');
  const careerProfile = oneOf(body.careerProfile, profileIds, 'Career profile');
  const confirmed = confirmedSkills(body.confirmedSkills);
  if (!body.content || typeof body.content !== 'object') throw badRequest('Send the approved resume in "content".');
  const content = normalizeResume(body.content);
  const jobId = isUuid(body.jobDescriptionId) ? body.jobDescriptionId : null;
  const master = await requireMaster(db);
  const ats = job.analysis ? calculateATSCompatibility(content, job.analysis, { master }) : null;
  const id = await db.rpc('save_tailored_resume', {
    p: {
      jobDescriptionId: jobId, name: text(body.name, 'Resume name', { min: 1 }), targetCompany: job.company, targetTitle: job.jobTitle,
      jobSnapshot: job, careerProfile, template, content, confirmedSkills: confirmed, ats, versionLabel: 'First version', trackApplication: true,
    },
  });
  return c.json({ id }, 201);
});

resumes.get('/resume/:id', async (c) => c.json(full(await loadResume(c.get('db'), uuidParam(c)))));

/** Applies a change if the caller has seen the latest revision; otherwise another tab or device got there first. */
async function saveResume(db, id, revision, patch) {
  const current = await loadResume(db, id);
  if (current.revision !== revision) {
    throw new ApiError(409, 'stale_revision', 'This resume was changed somewhere else. Reload to get the latest version.');
  }
  const next = { ...patch, revision: revision + 1 };
  if (patch.content) {
    const master = await loadMaster(db);
    next.ats_score = calculateATSCompatibility(patch.content, current.job_snapshot.analysis, { master: master?.resume }).overall;
  }
  const row = await db.update('tailored_resumes', `id=eq.${id}&revision=eq.${revision}`, next);
  if (!row) throw new ApiError(409, 'stale_revision', 'This resume was changed somewhere else. Reload to get the latest version.');
  return row;
}

resumes.put('/resume/:id', async (c) => {
  const id = uuidParam(c);
  const body = await readJson(c);
  if (!Number.isInteger(body.revision)) throw badRequest('Send the revision you are editing.');
  const patch = {};
  if (body.name !== undefined) patch.name = text(body.name, 'Resume name', { min: 1 });
  if (body.template !== undefined) patch.template = oneOf(body.template, templateIds, 'Template');
  if (body.content !== undefined) {
    if (!body.content || typeof body.content !== 'object') throw badRequest('The resume content is not valid.');
    patch.content = normalizeResume(body.content);
  }
  if (!Object.keys(patch).length) throw badRequest('There is nothing to change.');
  const row = await saveResume(c.get('db'), id, body.revision, patch);
  return c.json({ ...summary(row), revision: row.revision });
});

resumes.delete('/resume/:id', async (c) => {
  const id = uuidParam(c);
  const db = c.get('db');
  if (!await db.remove('tailored_resumes', id)) throw notFound('That resume');
  c.executionCtx.waitUntil(Promise.allSettled([
    db.deleteFiles('generated-resumes', [`${id}.pdf`, `${id}.docx`]),
    db.deleteFiles('exported-documents', [`ats-${id}.pdf`, `ats-${id}.docx`]),
  ]));
  return c.body(null, 204);
});

resumes.post('/resume/:id/duplicate', async (c) => {
  const db = c.get('db');
  const r = await loadResume(db, uuidParam(c));
  const master = await loadMaster(db);
  const id = await db.rpc('save_tailored_resume', {
    p: {
      jobDescriptionId: r.job_description_id, name: `${r.name} (copy)`.slice(0, 200), targetCompany: r.target_company, targetTitle: r.target_title,
      jobSnapshot: r.job_snapshot, careerProfile: r.career_profile, template: r.template, content: r.content, confirmedSkills: r.confirmed_skills,
      ats: calculateATSCompatibility(r.content, r.job_snapshot.analysis, { master: master?.resume }), versionLabel: `Copied from ${r.name}`, trackApplication: false,
    },
  });
  return c.json({ id }, 201);
});

// Proposes new wording for one section. The editor applies it only if the user accepts.
resumes.post('/resume/:id/regenerate', async (c) => {
  const db = c.get('db');
  const body = await readJson(c);
  const section = oneOf(body.section, ['summary', 'experience', 'projects'], 'Section');
  const request = text(body.request, 'Your request', { max: 300 });
  const [r, master] = await Promise.all([loadResume(db, uuidParam(c)), requireMaster(db)]);
  const resume = body.content ? normalizeResume(body.content) : r.content;
  const key = { experience: 'experiences', projects: 'projects' }[section];
  if (key) {
    const source = master[key].find((x) => x.id === body.itemId);
    if (!source || !resume[key].some((x) => x.id === body.itemId)) {
      throw new ApiError(409, 'no_source', 'This entry is not linked to your master resume, so there are no verified facts to rewrite from.');
    }
    if (![...(source.bullets ?? []), ...(source.responsibilities ?? []), ...(source.achievements ?? [])].length) {
      throw new ApiError(409, 'no_source', 'This entry has no bullet points in your master resume to work from.');
    }
  }
  const { resume: draft, review } = await withAi(c, 'improve_section', () => improveResumeSection(c.env, {
    master, resume, job: r.job_snapshot, analysis: normalizeAnalysis(r.job_snapshot.analysis), careerProfile: r.career_profile,
    confirmed: r.confirmed_skills, section, itemId: body.itemId, request,
  }));
  const pick = section === 'summary' ? draft.summary : draft[key].find((x) => x.id === body.itemId);
  return c.json({ section, itemId: body.itemId ?? null, proposal: pick, review });
});

resumes.get('/versions', async (c) => {
  const rows = await c.get('db').select('resume_versions?select=id,resume_id,version_number,label,template,ats_score,created_at,tailored_resumes(name)&order=created_at.desc&limit=300');
  return c.json({ versions: rows.map((v) => ({ ...version(v), resumeName: v.tailored_resumes?.name ?? '' })) });
});

resumes.get('/version/:id', async (c) => {
  const v = await c.get('db').one(`resume_versions?id=eq.${uuidParam(c)}&select=*,tailored_resumes(name)`);
  if (!v) throw notFound('That version');
  return c.json({ ...version(v), resumeName: v.tailored_resumes?.name ?? '', content: normalizeResume(v.content) });
});

resumes.get('/resume/:id/versions', async (c) => {
  const rows = await c.get('db').select(`resume_versions?resume_id=eq.${uuidParam(c)}&select=id,resume_id,version_number,label,template,ats_score,created_at&order=version_number.desc`);
  return c.json({ versions: rows.map(version) });
});

resumes.post('/resume/:id/versions', async (c) => {
  const body = await readJson(c);
  return c.json(version(await c.get('db').rpc('create_resume_version', { p_resume_id: uuidParam(c), p_label: text(body.label, 'Version name') })), 201);
});

// Restoring keeps the current state as a version first, so it can always be undone.
resumes.post('/resume/:id/restore', async (c) => {
  const db = c.get('db');
  const id = uuidParam(c);
  const body = await readJson(c);
  if (!isUuid(body.versionId) || !Number.isInteger(body.revision)) throw badRequest('Choose a version to restore.');
  const v = await db.one(`resume_versions?id=eq.${body.versionId}&resume_id=eq.${id}&select=*`);
  if (!v) throw notFound('That version');
  await db.rpc('create_resume_version', { p_resume_id: id, p_label: `Before restoring version ${v.version_number}` });
  return c.json(full(await saveResume(db, id, body.revision, { content: normalizeResume(v.content), template: v.template })));
});
