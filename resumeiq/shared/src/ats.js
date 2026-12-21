import { cleanText, resumeEvidence, resumeLines } from './resume.js';
import { contentWords, hasTerm, indexLines, uniqueTerms } from './terms.js';
import { yearsOfExperience } from './dates.js';

export const ATS_DISCLAIMER = "This is ResumeIQ's own estimate of how well the resume matches the job description. "
  + 'It is not a score from, or a guarantee about, any external applicant tracking system.';

const strings = (v, max = 40, chars = 300) =>
  (Array.isArray(v) ? v : []).map((x) => cleanText(x, chars)).filter(Boolean).slice(0, max);

/** Coerces a stored or model-produced job analysis into a known shape. */
export function normalizeAnalysis(a) {
  const x = a && typeof a === 'object' ? a : {};
  return {
    overview: cleanText(x.overview, 800),
    seniority: cleanText(x.seniority, 80),
    minYearsExperience: Number.isFinite(x.minYearsExperience) && x.minYearsExperience > 0 ? Math.min(50, x.minYearsExperience) : null,
    requiredSkills: uniqueTerms(strings(x.requiredSkills, 40, 80)),
    preferredSkills: uniqueTerms(strings(x.preferredSkills, 30, 80)),
    technicalRequirements: uniqueTerms(strings(x.technicalRequirements, 40, 80)),
    responsibilities: strings(x.responsibilities, 20),
    experienceRequirements: strings(x.experienceRequirements, 12),
    qualifications: strings(x.qualifications, 12),
    industryTerms: uniqueTerms(strings(x.industryTerms, 25, 80)),
    atsKeywords: uniqueTerms(strings(x.atsKeywords, 40, 80)),
    coreCompetencies: uniqueTerms(strings(x.coreCompetencies, 20, 80)),
  };
}

export const jobTerms = (a) =>
  uniqueTerms([...a.requiredSkills, ...a.technicalRequirements, ...a.preferredSkills, ...a.atsKeywords, ...a.coreCompetencies]);

/** Splits the job's skills into what the profile shows, what the user confirmed, and what is missing. */
export function identifyMatchingSkills(resume, analysis, confirmed = []) {
  const index = indexLines([...resumeEvidence(resume).split('\n'), ...confirmed.map((c) => c.name)]);
  const required = uniqueTerms([...analysis.requiredSkills, ...analysis.technicalRequirements]);
  const preferred = uniqueTerms(analysis.preferredSkills).filter((p) => !hasTerm(p, indexLines(required)));
  const split = (list) => ({ matched: list.filter((t) => hasTerm(t, index)), missing: list.filter((t) => !hasTerm(t, index)) });
  return { required: split(required), preferred: split(preferred) };
}

/** Ranks experiences and projects by how much of the job they evidence (0-1). */
export function analyseExperienceRelevance(resume, analysis) {
  const terms = jobTerms(analysis);
  const duties = analysis.responsibilities.map(contentWords).filter((w) => w.length);
  const score = (lines) => {
    const index = indexLines(lines.filter(Boolean));
    const words = new Set(index.flatMap((l) => [...l.stems]));
    const t = terms.length ? terms.filter((x) => hasTerm(x, index)).length / Math.min(terms.length, 12) : 0;
    const d = duties.length ? duties.filter((w) => w.filter((x) => words.has(x)).length / w.length >= 0.3).length / duties.length : 0;
    return Math.round(Math.min(1, 0.6 * Math.min(1, t) + 0.4 * d) * 100) / 100;
  };
  return {
    experiences: resume.experiences.map((e) => ({ id: e.id, score: score([e.title, ...e.responsibilities, ...e.achievements]) })),
    projects: resume.projects.map((p) => ({ id: p.id, score: score([p.name, p.description, p.technologies.join(', '), ...p.bullets]) })),
  };
}

const DEGREES = [
  [4, /\b(ph\.?\s?d|doctorate|doctoral)\b/i],
  [3, /\b(master'?s?|m\.?sc|mba|m\.?tech|m\.?eng|m\.?a\.?|m\.?s\.?|mca|m\.?des|postgraduate)(?=\W|$)/i],
  [2, /\b(bachelor'?s?|b\.?sc|b\.?tech|b\.?eng|b\.?e\.|b\.?a\.?|b\.?s\.?|bca|bba|b\.?com|b\.?des|undergraduate degree|degree)(?=\W|$)/i],
  [1, /\b(diploma|associate'?s?|foundation degree)\b/i],
];
const levels = (text) => DEGREES.filter(([, re]) => re.test(text)).map(([n]) => n);

const pct = (hit, all) => (all ? Math.round((hit / all) * 100) : null);

export function formattingWarnings(resume) {
  const w = [];
  const has = (k) => resume.sectionOrder.includes(k);
  if (!resume.contact.fullName) w.push('Your name is missing from the top of the resume.');
  if (!resume.contact.email) w.push('Add an email address: most systems use it as the candidate identifier.');
  if (!resume.contact.phone) w.push('Add a phone number to the contact line.');
  if (!has('summary') || !resume.summary) w.push('There is no professional summary.');
  else if (resume.summary.length > 900) w.push('The summary is long. Three or four sentences scan better.');
  if (!has('experience') || !resume.experiences.length) w.push('There is no work experience section.');
  if (!has('skills') || !resume.skills.length) w.push('There is no skills section, which many systems parse separately.');
  if (has('experience')) for (const e of resume.experiences) {
    const label = [e.title, e.company].filter(Boolean).join(' at ') || 'A role';
    const bullets = [...e.responsibilities, ...e.achievements];
    if (!e.startDate) w.push(`${label} has no start date, so its duration cannot be parsed.`);
    if (!bullets.length) w.push(`${label} has no bullet points.`);
    if (bullets.some((b) => b.length > 280)) w.push(`${label} has a bullet longer than about two lines.`);
  }
  if (resume.skills.length > 45) w.push('More than 45 skills are listed. Trim to the ones that matter for this role.');
  const text = resumeLines(resume).map((l) => l.text).join(' ');
  const words = text.split(/\s+/).length;
  if (words > 1100) w.push(`The resume is about ${words} words. Aim for under two pages.`);
  if (/[\u2190-\u21ff\u2500-\u27bf\u{1f000}-\u{1faff}]/u.test(text)) w.push('Symbols or emoji were found. Some parsers drop or garble them.');
  return w;
}

/**
 * Estimated ATS compatibility. Categories the job says nothing about are left
 * out and the remaining weights are rescaled, so they neither help nor hurt.
 */
export function calculateATSCompatibility(resume, rawAnalysis, { master = null, now } = {}) {
  const analysis = normalizeAnalysis(rawAnalysis);
  const lines = resumeLines(resume);
  const index = indexLines(lines.map((l) => l.text));
  const masterIndex = master ? indexLines(resumeEvidence(master).split('\n')) : null;
  const split = (terms) => ({ matched: terms.filter((t) => hasTerm(t, index)), missing: terms.filter((t) => !hasTerm(t, index)) });

  const required = split(analysis.requiredSkills);
  const technical = split(analysis.technicalRequirements);
  const preferred = split(analysis.preferredSkills);
  const all = split(uniqueTerms([...jobTerms(analysis), ...analysis.industryTerms]));

  // Experience: how many duties are reflected in role/project bullets, plus years if stated.
  const work = indexLines(lines.filter((l) => l.section === 'experience' || l.section === 'projects').map((l) => l.text));
  const workWords = new Set(work.flatMap((l) => [...l.stems]));
  const duties = analysis.responsibilities.map(contentWords).filter((w) => w.length);
  const dutyScore = duties.length
    ? duties.reduce((s, w) => s + Math.min(1, w.filter((x) => workWords.has(x)).length / w.length / 0.5), 0) / duties.length : null;
  const years = yearsOfExperience((master ?? resume).experiences, now);
  const yearScore = analysis.minYearsExperience && years !== null ? Math.min(1, years / analysis.minYearsExperience) : null;
  const parts = [[dutyScore, 0.7], [yearScore, 0.3]].filter(([v]) => v !== null);
  const experience = parts.length ? Math.round((parts.reduce((s, [v, w]) => s + v * w, 0) / parts.reduce((s, [, w]) => s + w, 0)) * 100) : null;

  // Education: the lowest degree level the job accepts against the highest the resume shows.
  const need = levels(analysis.qualifications.join('\n'));
  const have = Math.max(0, ...levels(lines.filter((l) => l.section === 'education').map((l) => l.text).join('\n')));
  const education = need.length ? (have >= Math.min(...need) ? 100 : have ? 50 : 0) : null;

  const categories = [
    { id: 'required', label: 'Required skills', weight: 30, score: pct(required.matched.length, analysis.requiredSkills.length) },
    { id: 'technical', label: 'Technical skills', weight: 20, score: pct(technical.matched.length, analysis.technicalRequirements.length) },
    { id: 'keywords', label: 'Keyword coverage', weight: 20, score: pct(all.matched.length, all.matched.length + all.missing.length) },
    { id: 'experience', label: 'Experience relevance', weight: 20, score: experience },
    { id: 'education', label: 'Education relevance', weight: 10, score: education },
  ];
  const scored = categories.filter((c) => c.score !== null);
  const total = scored.reduce((s, c) => s + c.weight, 0);
  const overall = total ? Math.round(scored.reduce((s, c) => s + c.score * c.weight, 0) / total) : 0;

  const important = uniqueTerms([...required.missing, ...technical.missing, ...preferred.missing]);
  const available = masterIndex ? important.filter((t) => hasTerm(t, masterIndex)) : [];
  const gaps = important.filter((t) => !available.includes(t));

  const suggestions = [];
  for (const t of available.slice(0, 8)) suggestions.push({ type: 'add', text: `“${t}” is in your master resume but not in this version. Bring it back in.` });
  if (gaps.length) suggestions.push({ type: 'gap', text: `Not found in your profile: ${gaps.slice(0, 10).join(', ')}. Add these only if you genuinely have the experience.` });
  const skillsOnly = required.matched.filter((t) => !hasTerm(t, work)).slice(0, 5);
  if (skillsOnly.length && work.length) suggestions.push({ type: 'evidence', text: `Listed but not shown in any role or project: ${skillsOnly.join(', ')}. Mention where you used them if you can.` });
  if (yearScore !== null && yearScore < 1) suggestions.push({ type: 'gap', text: `The job asks for ${analysis.minYearsExperience}+ years; your dated roles add up to about ${years}.` });
  if (education !== null && education < 100) suggestions.push({ type: 'gap', text: 'The job mentions a qualification level that your education section does not show.' });

  return {
    overall,
    categories,
    matchedKeywords: all.matched,
    missingKeywords: all.missing,
    relevantSkills: resume.skills.map((s) => s.name).filter((s) => jobTerms(analysis).some((t) => hasTerm(t, indexLines([s])) || hasTerm(s, indexLines([t])))),
    missingRequired: required.missing,
    availableInMaster: available,
    gaps,
    suggestions,
    warnings: formattingWarnings(resume),
    disclaimer: ATS_DISCLAIMER,
  };
}

