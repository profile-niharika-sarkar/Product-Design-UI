import { normalizeResume } from '@resumeiq/shared';
import { ApiError, notFound } from './errors.js';

const MASTER_SELECT = 'master_resumes?select=*,work_experiences(*),education(*),skills(*),projects(*),certifications(*)'
  + ['work_experiences', 'education', 'skills', 'projects', 'certifications'].map((t) => `&${t}.order=position`).join('');

/** Loads the master profile as the shared resume shape, or null if there is none yet. */
export async function loadMaster(db) {
  const m = await db.one(MASTER_SELECT);
  if (!m) return null;
  const resume = normalizeResume({
    contact: m.contact, headline: m.headline, summary: m.summary, customSections: m.custom_sections, sectionOrder: m.section_order,
    experiences: m.work_experiences.map((e) => ({ ...e, startDate: e.start_date, endDate: e.end_date, isCurrent: e.is_current })),
    education: m.education.map((e) => ({ ...e, startDate: e.start_date, endDate: e.end_date })),
    skills: m.skills,
    projects: m.projects,
    certifications: m.certifications.map((x) => ({ ...x, issueDate: x.issue_date, expiryDate: x.expiry_date })),
  });
  return { resume, sourceFile: m.source_file_path ? { path: m.source_file_path, name: m.source_file_name } : null, updatedAt: m.updated_at };
}

export async function requireMaster(db) {
  const m = await loadMaster(db);
  if (!m) throw new ApiError(409, 'no_master_resume', 'Add your master resume first.');
  return m.resume;
}

export async function loadResume(db, id) {
  const r = await db.one(`tailored_resumes?id=eq.${id}&select=*`);
  if (!r) throw notFound('That resume');
  return { ...r, content: normalizeResume(r.content) };
}
