import {
  analyseExperienceRelevance, applySection, applyTailoring, CAREER_PROFILES, encodeSources, identifyMatchingSkills,
  normalizeAnalysis, normalizeResume, normalizeTerm, yearsOfExperience,
} from '@resumeiq/shared';
import { callModel } from './client.js';
import { bulletsSchema, jobAnalysisSchema, masterResumeSchema, summarySchema, tailoredResumeSchema } from './schemas.js';
import { extractPrompt, jobPrompt, sectionPrompt, tailorPrompt } from './prompts.js';

// Matching, relevance, scoring and validation are deterministic code in
// @resumeiq/shared. Only reading and writing prose costs tokens.
export { analyseExperienceRelevance, calculateATSCompatibility, identifyMatchingSkills, validateResumeContent } from '@resumeiq/shared';

const focusOf = (id) => (CAREER_PROFILES.find((p) => p.id === id) ?? CAREER_PROFILES[0]).focus;

export async function extractMasterResume(env, text) {
  const { data, ...meta } = await callModel(env, {
    name: 'master_resume', schema: masterResumeSchema, system: extractPrompt, input: text, maxTokens: 12000,
  });
  const resume = normalizeResume(data);
  // Extraction should only ever copy. Point out names and dates that are not in the document.
  const flat = ` ${normalizeTerm(text)} `;
  const missing = (v) => v && !flat.includes(normalizeTerm(v));
  const unverified = [
    ...resume.experiences.flatMap((e) => [e.company, e.title, e.startDate, e.endDate]),
    ...resume.education.flatMap((e) => [e.institution, e.degree, e.startDate, e.endDate]),
    ...resume.certifications.map((c) => c.name), ...resume.skills.map((s) => s.name),
    resume.contact.fullName, resume.contact.email, resume.contact.phone,
  ].filter(missing);
  return { resume, unverified: [...new Set(unverified)].slice(0, 20), ...meta };
}

export async function analyseJobDescription(env, job) {
  const { data, ...meta } = await callModel(env, {
    name: 'job_analysis', schema: jobAnalysisSchema, system: jobPrompt, maxTokens: 4000,
    input: `Job title: ${job.jobTitle}\nCompany: ${job.company || 'not stated'}\n\n${job.description}`,
  });
  return { analysis: normalizeAnalysis(data), ...meta };
}

const jobForPrompt = (job, a) => ({
  title: job.jobTitle, company: job.company, seniority: a.seniority, overview: a.overview, requiredSkills: a.requiredSkills,
  preferredSkills: a.preferredSkills, technicalRequirements: a.technicalRequirements, responsibilities: a.responsibilities,
  keywords: a.atsKeywords, competencies: a.coreCompetencies,
});

export async function generateTailoredResume(env, { master, job, analysis, careerProfile, confirmed }) {
  const sources = encodeSources(master);
  const relevance = new Map(analyseExperienceRelevance(master, analysis).experiences.map((r) => [r.id, r.score]));
  // Old roles with no overlap are kept word for word, so sending them would only cost tokens.
  const experiences = sources.experiences.filter((e, i) => i < 4 || relevance.get(sources.refs.get(e.ref).item.id) > 0);
  const years = yearsOfExperience(master.experiences);
  const { data, ...meta } = await callModel(env, {
    name: 'tailored_resume', schema: tailoredResumeSchema, system: tailorPrompt(focusOf(careerProfile)), maxTokens: 8000,
    input: JSON.stringify({
      job: jobForPrompt(job, analysis),
      profile: {
        headline: master.headline, summary: master.summary, ...(years >= 1 && { yearsOfExperience: Math.floor(years) }),
        experiences, projects: sources.projects, skills: master.skills.map((s) => s.name),
        education: master.education.map((e) => [e.degree, e.field, e.institution].filter(Boolean).join(', ')),
        certifications: master.certifications.map((c) => c.name),
      },
      confirmedSkills: confirmed,
    }),
  });
  return { ...applyTailoring(master, data, { analysis, confirmed, sources }), skills: identifyMatchingSkills(master, analysis, confirmed), ...meta };
}

/** Rewrites the summary, or the bullets of one role or project. Returns a proposal; nothing is saved. */
export async function improveResumeSection(env, { master, resume, job, analysis, careerProfile, confirmed, section, itemId, request }) {
  const base = { job: jobForPrompt(job, analysis), confirmedSkills: confirmed, request };
  const system = sectionPrompt(focusOf(careerProfile));
  if (section === 'summary') {
    const years = yearsOfExperience(master.experiences);
    const { data, ...meta } = await callModel(env, {
      name: 'summary', schema: summarySchema, system: `${system}\nReturn text: a professional summary of three or four sentences.`, maxTokens: 1500,
      input: JSON.stringify({
        ...base, current: resume.summary,
        source: {
          summary: master.summary, ...(years >= 1 && { yearsOfExperience: Math.floor(years) }), skills: master.skills.map((s) => s.name),
          roles: master.experiences.slice(0, 5).map((e) => ({ title: e.title, company: e.company, achievements: e.achievements, responsibilities: e.responsibilities.slice(0, 4) })),
        },
      }),
    });
    return { ...applySection(master, resume, { section }, data, { analysis, confirmed }), ...meta };
  }
  const key = section === 'experience' ? 'experiences' : 'projects';
  const item = master[key].find((x) => x.id === itemId);
  const sources = encodeSources(master, { experiences: [], projects: [], [key]: [item] });
  const current = resume[key].find((x) => x.id === itemId);
  const { data, ...meta } = await callModel(env, {
    name: 'bullets', schema: bulletsSchema, system, maxTokens: 2500,
    input: JSON.stringify({ ...base, source: sources[key][0], current: current.bullets ?? [...current.responsibilities, ...current.achievements] }),
  });
  return { ...applySection(master, resume, { section, itemId }, data, { analysis, confirmed, sources }), ...meta };
}
