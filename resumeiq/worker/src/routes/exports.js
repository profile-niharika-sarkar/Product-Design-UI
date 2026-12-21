import { Hono } from 'hono';
import { buildLayout, calculateATSCompatibility, FILE_TYPES, isResumeEmpty, isUuid, normalizeResume, TEMPLATES } from '@resumeiq/shared';
import { renderDocx } from '../export/docx.js';
import { renderPdf } from '../export/pdf.js';
import { buildReport } from '../export/report.js';
import { ApiError, badRequest, notFound } from '../lib/errors.js';
import { loadMaster, loadResume, requireMaster } from '../lib/records.js';
import { oneOf, readJson } from '../lib/validate.js';

export const exports_ = new Hono();

const slug = (s) => s.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').slice(0, 80) || 'resume';

/** Resolves what to export from saved data. Content is never taken from the request. */
async function resolve(db, body) {
  if (body.source === 'master') {
    const resume = await requireMaster(db);
    return { layout: buildLayout(resume, oneOf(body.template ?? 'classic', Object.keys(TEMPLATES), 'Template')), resume, title: `${resume.contact.fullName || 'Master'} Resume`, bucket: 'exported-documents', file: 'master-resume' };
  }
  if (!isUuid(body.resumeId)) throw badRequest('Choose a resume to export.');
  const r = await loadResume(db, body.resumeId);
  if (body.source === 'ats') {
    if (!r.job_snapshot.analysis) throw new ApiError(409, 'no_analysis', 'This resume has no job analysis to report on.');
    const master = await loadMaster(db);
    const ats = calculateATSCompatibility(r.content, r.job_snapshot.analysis, { master: master?.resume });
    return { layout: buildReport(r, ats), resume: r.content, title: `ATS Report - ${r.name}`, bucket: 'exported-documents', file: `ats-${r.id}` };
  }
  let { content, template, name } = r;
  let version = '';
  if (body.versionId) {
    const v = isUuid(body.versionId) && await db.one(`resume_versions?id=eq.${body.versionId}&resume_id=eq.${r.id}&select=*`);
    if (!v) throw notFound('That version');
    content = normalizeResume(v.content);
    template = v.template;
    version = ` v${v.version_number}`;
  }
  return { layout: buildLayout(content, template), resume: content, title: `${name}${version}`, bucket: version ? null : 'generated-resumes', file: r.id };
}

const handler = (format, render) => async (c) => {
  const body = await readJson(c);
  oneOf(body.source ?? 'resume', ['resume', 'master', 'ats'], 'Source');
  const pageSize = oneOf(body.pageSize ?? 'a4', ['a4', 'letter'], 'Page size');
  const db = c.get('db');
  const { layout, resume, title, bucket, file } = await resolve(db, body);
  if (body.source !== 'ats' && isResumeEmpty(resume)) throw new ApiError(409, 'empty_resume', 'There is nothing to export yet.');
  const bytes = render(layout, { title, author: resume.contact.fullName, pageSize });
  // Keep the latest export of each document in private storage. The download does not depend on it.
  if (bucket && !body.preview) c.executionCtx.waitUntil(db.putFile(bucket, `${file}.${format}`, bytes, FILE_TYPES[format]).catch(() => {}));
  return c.body(bytes, 200, { 'Content-Type': FILE_TYPES[format], 'Content-Disposition': `attachment; filename="${slug(title)}.${format}"` });
};

exports_.post('/resume/export/pdf', handler('pdf', renderPdf));
exports_.post('/resume/export/docx', handler('docx', renderDocx));
