import { normalizeResume, resumeEvidence } from './resume.js';
import { hasTerm, indexLines, normalizeTerm, stem } from './terms.js';
import { jobTerms } from './ats.js';
import { yearsOfExperience } from './dates.js';

// The fabrication guard. The model only ever returns rewritten prose that points
// at source bullets; employers, titles, dates, education and certifications are
// copied from the master resume by code. Prose is then checked against evidence:
//   blocked - a number, tool or proper noun with no support. The original wording is restored.
//   review  - supported somewhere in the profile, but the user should confirm it for this role.

const NUMBER_WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20, thirty: 30, fifty: 50 };
const MAGNITUDES = /\b(doubl|tripl|quadrupl|halv|dozens?|hundreds?|thousands?|millions?|billions?)\w*/gi;
const LEADERSHIP = /\b(led|lead|leading|managed|managing|headed|directed|spearheaded|oversaw|owned|founded|mentored|supervised)\b/gi;
const LEAD_STEMS = { led: /\b(led|lead|leading|leader|leadership)\b/i, manag: /\bmanag/i, mentor: /\bmentor/i, own: /\bown(ed|er|ership|ing)\b/i };

function numbersIn(text) {
  const s = String(text).toLowerCase().replace(/\b[a-z]+\b/g, (w) => (NUMBER_WORDS[w] ? ` ${NUMBER_WORDS[w]} ` : w));
  // Digits glued to letters (GA4, HTML5, K8s) are names, checked as terms instead.
  return new Set([...s.matchAll(/(?<![a-z\d.])\d[\d,]*(?:\.\d+)?/g)].map((m) => String(parseFloat(m[0].replace(/,/g, '')))));
}
const magnitudesIn = (text) => new Set([...String(text).matchAll(MAGNITUDES)].map((m) => m[1].toLowerCase().replace(/s$/, '')));

// Words written like names (Cypress, JMeter, GA4, C++) that are not merely sentence-initial.
function nameLikeWords(text) {
  const out = [];
  for (const sentence of String(text).split(/(?<=[.!?:;])\s+/)) {
    sentence.split(/[\s,()/]+/).forEach((raw, i) => {
      const w = raw.replace(/^[^\p{L}\p{N}.]+|[^\p{L}\p{N}+#]+$/gu, '').replace(/['’]s$/, '');
      if (w.length < 2) return;
      const inner = /\p{Lu}/u.test(w.slice(1)) || (/\p{L}/u.test(w) && /[\d+#]/.test(w));
      if (inner || (i > 0 && /^\p{Lu}/u.test(w))) out.push(w);
    });
  }
  return out;
}

function supportedWord(word, evidenceIndex) {
  if (hasTerm(word, evidenceIndex)) return true;
  // "Test-Driven" or "End-to-End" style compounds: each part must be known.
  const parts = normalizeTerm(word).split(/[-&]/).filter((p) => p.length > 2);
  return parts.every((p) => evidenceIndex.some((l) => l.stems.has(stem(p))));
}

/**
 * @param text      generated prose
 * @param evidence  { local, global, terms, allowedNumbers } - local is the source for this item, global the whole profile
 */
export function checkText(text, { local, global, terms = [], allowedNumbers = [] }) {
  const blocked = [];
  const review = [];
  const localIndex = indexLines(local.split('\n'));
  const globalIndex = indexLines(global.split('\n'));
  const textIndex = indexLines([text]);

  const known = numbersIn(local);
  for (const n of allowedNumbers) known.add(String(n));
  for (const n of numbersIn(text)) if (!known.has(n)) blocked.push(`The figure “${n}” is not in your original text.`);
  const mags = magnitudesIn(local);
  for (const m of magnitudesIn(text)) if (!mags.has(m)) blocked.push(`The scale “${m}…” is not in your original text.`);

  const seen = new Set();
  const consider = (term, strict) => {
    const key = normalizeTerm(term);
    if (!key || seen.has(key)) return;
    seen.add(key);
    const ok = strict ? (i) => hasTerm(term, i) : (i) => supportedWord(term, i);
    if (!ok(globalIndex)) blocked.push(`“${term}” does not appear anywhere in your profile.`);
    else if (!ok(localIndex)) review.push(`“${term}” is in your profile, but not for this item. Confirm it applies here.`);
  };
  for (const t of terms) if (hasTerm(t, textIndex)) consider(t, true);
  for (const w of nameLikeWords(text)) consider(w, false);

  for (const m of new Set([...text.matchAll(LEADERSHIP)].map((x) => x[1].toLowerCase()))) {
    const re = m.startsWith('le') ? LEAD_STEMS.led : m.startsWith('manag') ? LEAD_STEMS.manag
      : m === 'mentored' ? LEAD_STEMS.mentor : m === 'owned' ? LEAD_STEMS.own : new RegExp(`\\b${m}\\b`, 'i');
    if (!re.test(local)) review.push(`“${m}” suggests more seniority than your original wording. Confirm it is accurate.`);
  }
  return { blocked, review };
}

const confirmedText = (confirmed) => confirmed.map((c) => `${c.name}\n${c.note ?? ''}`).join('\n');
const statusOf = (r) => (r.blocked.length ? 'blocked' : r.review.length ? 'review' : 'ok');

/** Compact, id-coded view of the master resume for prompts, plus the map back to real records. */
export function encodeSources(master, { experiences = master.experiences, projects = master.projects } = {}) {
  const refs = new Map();
  const enc = (list, prefix, map) => list.map((item, i) => {
    const ref = `${prefix}${i + 1}`;
    refs.set(ref, { item, bullets: new Map() });
    return map(item, ref);
  });
  const bullets = (ref, list, kind) => list.map((text) => {
    const b = refs.get(ref).bullets;
    const id = `${ref}.${b.size + 1}`;
    b.set(id, { text, kind });
    return { id, text };
  });
  return {
    refs,
    experiences: enc(experiences, 'e', (e, ref) => ({
      ref, title: e.title, company: e.company, dates: [e.startDate, e.isCurrent ? 'Present' : e.endDate].filter(Boolean).join(' - '),
      responsibilities: bullets(ref, e.responsibilities, 'responsibility'), achievements: bullets(ref, e.achievements, 'achievement'),
    })),
    projects: enc(projects, 'p', (p, ref) => ({
      ref, name: p.name, role: p.role, technologies: p.technologies, description: p.description, bullets: bullets(ref, p.bullets, 'project'),
    })),
  };
}

const itemText = (i) => [i.title, i.company, i.name, i.role, i.description, ...(i.technologies ?? []),
  ...(i.responsibilities ?? []), ...(i.achievements ?? []), ...(i.bullets ?? [])].filter(Boolean).join('\n');

function guardBullets(generated, entry, ctx, section, label, review) {
  const kept = [];
  const used = new Set();
  const local = `${itemText(entry.item)}\n${ctx.confirmed}`;
  for (const b of generated ?? []) {
    const text = String(b?.text ?? '').trim();
    const sources = (b?.sourceIds ?? []).filter((id) => entry.bullets.has(id));
    if (!text) continue;
    if (!sources.length) {
      review.push({ section, label, original: '', tailored: text, final: '', status: 'blocked', issues: ['This line did not point to anything in your resume, so it was removed.'] });
      continue;
    }
    const kind = entry.bullets.get(sources[0]).kind;
    const original = sources.map((id) => entry.bullets.get(id).text).join('\n');
    const check = checkText(text, { ...ctx, local });
    const status = statusOf(check);
    if (status === 'blocked') {
      for (const id of sources) if (!used.has(id)) { used.add(id); kept.push({ text: entry.bullets.get(id).text, kind: entry.bullets.get(id).kind }); }
    } else {
      sources.forEach((id) => used.add(id));
      kept.push({ text, kind });
    }
    review.push({ section, label, itemId: entry.item.id, original, tailored: text, final: status === 'blocked' ? original : text, status, issues: [...check.blocked, ...check.review] });
  }
  return kept;
}

function guardProse(text, original, ctx, section, label, review, itemId) {
  const t = String(text ?? '').trim();
  if (!t || t === original) return original;
  const check = checkText(t, ctx);
  const status = statusOf(check);
  const final = status === 'blocked' ? original : t;
  review.push({ section, label, itemId, original, tailored: t, final, status, issues: [...check.blocked, ...check.review] });
  return final;
}

function guardContext(master, analysis, confirmed) {
  const conf = confirmedText(confirmed);
  const years = yearsOfExperience(master.experiences);
  return {
    confirmed: conf,
    global: `${resumeEvidence(master)}\n${master.experiences.map((e) => e.company).join('\n')}\n${conf}`,
    terms: jobTerms(analysis),
    allowedNumbers: [],
    years: years === null ? [] : [Math.floor(years), Math.round(years)].filter((n) => n > 0),
  };
}

/** Builds the tailored resume from model output. Facts come from `master`; only checked prose comes from the model. */
export function applyTailoring(master, output, { analysis, confirmed = [], sources }) {
  const review = [];
  const omitted = [];
  const ctx = guardContext(master, analysis, confirmed);

  const summary = guardProse(output.summary, master.summary, { ...ctx, local: ctx.global, allowedNumbers: ctx.years }, 'summary', 'Professional summary', review);

  const byRef = (list) => new Map((list ?? []).map((x) => [x.ref, x]));
  const aiExp = byRef(output.experiences);
  const experiences = [];
  let position = 0;
  for (const [ref, entry] of sources.refs) {
    if (!ref.startsWith('e')) continue;
    const label = [entry.item.title, entry.item.company].filter(Boolean).join(', ');
    const ai = aiExp.get(ref);
    position += 1;
    // The two latest roles always stay: dropping them would hide recent employment.
    if (ai && ai.include === false && position > 2) { omitted.push({ section: 'experience', id: entry.item.id, label }); continue; }
    const kept = ai ? guardBullets(ai.bullets, entry, ctx, 'experience', label, review) : [];
    experiences.push(kept.length ? {
      ...entry.item,
      responsibilities: kept.filter((b) => b.kind !== 'achievement').map((b) => b.text),
      achievements: kept.filter((b) => b.kind === 'achievement').map((b) => b.text),
    } : { ...entry.item });
  }

  const aiProj = byRef(output.projects);
  const projects = [];
  for (const [ref, entry] of sources.refs) {
    if (!ref.startsWith('p')) continue;
    const label = entry.item.name;
    const ai = aiProj.get(ref);
    if (ai && ai.include === false) { omitted.push({ section: 'projects', id: entry.item.id, label }); continue; }
    const kept = ai ? guardBullets(ai.bullets, entry, ctx, 'projects', label, review) : [];
    projects.push({
      ...entry.item,
      description: ai ? guardProse(ai.description, entry.item.description, { ...ctx, local: `${itemText(entry.item)}\n${ctx.confirmed}` }, 'projects', label, review, entry.item.id) : entry.item.description,
      bullets: kept.length ? kept.map((b) => b.text) : entry.item.bullets,
    });
  }

  // Skills can only be reordered or left out, never added, apart from ones the user confirmed.
  const pool = new Map(master.skills.map((s) => [normalizeTerm(s.name), s]));
  const picked = [];
  const take = (s) => { if (s && !picked.includes(s)) picked.push(s); };
  for (const name of output.skills ?? []) {
    const s = pool.get(normalizeTerm(name));
    if (s) take(s);
    else review.push({ section: 'skills', label: 'Skills', original: '', tailored: String(name), final: '', status: 'blocked', issues: ['This skill is not in your profile, so it was not added.'] });
  }
  if (!picked.length) master.skills.forEach(take);
  for (const s of master.skills) if (ctx.terms.some((t) => hasTerm(t, indexLines([s.name])))) take(s);
  const skills = [
    ...confirmed.filter((c) => !pool.has(normalizeTerm(c.name))).map((c) => ({ name: c.name, category: 'technical' })),
    ...picked,
  ];

  return { resume: normalizeResume({ ...master, summary, experiences, projects, skills }), review, omitted };
}

/** Rewrites one section of an existing tailored resume, under the same rules. */
export function applySection(master, resume, { section, itemId }, output, { analysis, confirmed = [], sources }) {
  const review = [];
  const ctx = guardContext(master, analysis, confirmed);
  const next = structuredClone(resume);
  if (section === 'summary') {
    const checked = guardProse(output.text, resume.summary, { ...ctx, local: ctx.global, allowedNumbers: ctx.years }, section, 'Professional summary', review);
    next.summary = checked;
  } else {
    const [entry] = sources.refs.values();
    const kept = guardBullets(output.bullets, entry, ctx, section, entry.item.title || entry.item.name, review);
    const target = next[section === 'experience' ? 'experiences' : 'projects'].find((x) => x.id === itemId);
    if (kept.length && section === 'experience') {
      target.responsibilities = kept.filter((b) => b.kind !== 'achievement').map((b) => b.text);
      target.achievements = kept.filter((b) => b.kind === 'achievement').map((b) => b.text);
    } else if (kept.length) target.bullets = kept.map((b) => b.text);
  }
  return { resume: normalizeResume(next), review };
}

/**
 * Compares a resume's facts with the master profile. Users may edit their own
 * resume freely, so differences are reported for review rather than refused.
 */
export function validateResumeContent(resume, master, { confirmed = [] } = {}) {
  const issues = [];
  const compare = (list, source, fields, name) => {
    const byId = new Map(source.map((x) => [x.id, x]));
    for (const x of list) {
      const s = byId.get(x.id);
      if (!s) { issues.push(`${name(x)} is not in your master resume.`); continue; }
      for (const [f, label] of fields) if (x[f] !== s[f]) issues.push(`${name(s)}: ${label} differs from your master resume.`);
    }
  };
  compare(resume.experiences, master.experiences, [['company', 'company'], ['title', 'job title'], ['startDate', 'start date'], ['endDate', 'end date'], ['isCurrent', 'current role']], (x) => [x.title, x.company].filter(Boolean).join(' at ') || 'A role');
  compare(resume.education, master.education, [['institution', 'institution'], ['degree', 'degree'], ['field', 'field'], ['startDate', 'start date'], ['endDate', 'end date']], (x) => x.degree || x.institution || 'An education entry');
  compare(resume.certifications, master.certifications, [['name', 'name'], ['issuer', 'issuer'], ['issueDate', 'issue date']], (x) => x.name || 'A certification');
  const known = indexLines([...resumeEvidence(master).split('\n'), ...confirmed.map((c) => c.name)]);
  const extra = resume.skills.filter((s) => !hasTerm(s.name, known)).map((s) => s.name);
  if (extra.length) issues.push(`Skills not in your master resume: ${extra.slice(0, 10).join(', ')}.`);
  return issues;
}

/** Switches one reviewed line between the tailored wording and the original. */
export function applyReviewChoice(resume, item, useOriginal) {
  const next = structuredClone(resume);
  const originals = item.original.split('\n').filter(Boolean);
  const from = useOriginal ? [item.tailored] : originals;
  const to = useOriginal ? originals : [item.tailored];
  if (item.section === 'summary') { next.summary = useOriginal ? item.original : item.tailored; return next; }
  const target = next[item.section === 'experience' ? 'experiences' : 'projects'].find((x) => x.id === item.itemId);
  if (!target) return next;
  if (item.section === 'projects' && target.description === from.join('\n')) { target.description = to.join('\n'); return next; }
  for (const key of ['responsibilities', 'achievements', 'bullets']) {
    const at = target[key]?.indexOf(from[0]) ?? -1;
    if (at < 0) continue;
    target[key].splice(at, 1, ...to);
    target[key] = target[key].filter((l) => to.includes(l) || !from.includes(l));
    return next;
  }
  return next;
}
