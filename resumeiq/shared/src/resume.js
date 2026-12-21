// The one resume shape used by the master profile, tailored resumes, the
// editor, scoring and every renderer.

export const STANDARD_SECTIONS = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  certifications: 'Certifications',
};
export const DEFAULT_SECTION_ORDER = Object.keys(STANDARD_SECTIONS);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v) => typeof v === 'string' && UUID.test(v);
const newId = () => crypto.randomUUID();

// Strips control characters (they corrupt XML and PDF output) and caps length.
export function cleanText(value, max = 500, multiline = false) {
  if (typeof value !== 'string') return '';
  let s = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u2028-\u202e\ufeff\ufffe\uffff]/g, '');
  s = multiline ? s.replace(/[\t ]+/g, ' ') : s.replace(/\s+/g, ' ');
  // toWellFormed: half of a surrogate pair is not valid XML or JSON for Postgres.
  return s.slice(0, max).toWellFormed().trim();
}
const cleanList = (v, maxItems, maxChars) =>
  (Array.isArray(v) ? v : []).slice(0, maxItems).map((x) => cleanText(x, maxChars)).filter(Boolean);
const cleanItems = (v, max, map) => {
  const seen = new Set();
  return (Array.isArray(v) ? v : []).slice(0, max).filter((x) => x && typeof x === 'object').map((x) => {
    const id = isUuid(x.id) && !seen.has(x.id) ? x.id : newId();
    seen.add(id);
    return { id, ...map(x) };
  });
};
const cleanUrl = (v) => {
  const s = cleanText(v, 500);
  return /^(javascript|data|vbscript):/i.test(s) ? '' : s;
};

export const emptyItem = {
  experiences: () => ({ id: newId(), company: '', title: '', location: '', startDate: '', endDate: '', isCurrent: false, responsibilities: [], achievements: [] }),
  projects: () => ({ id: newId(), name: '', role: '', url: '', description: '', technologies: [], bullets: [] }),
  skills: (name = '', category = 'technical') => ({ id: newId(), name, category }),
  education: () => ({ id: newId(), institution: '', degree: '', field: '', startDate: '', endDate: '', details: '' }),
  certifications: () => ({ id: newId(), name: '', issuer: '', issueDate: '', expiryDate: '', url: '' }),
  customSections: (title = 'New Section') => ({ id: newId(), title, items: [] }),
};

/** Coerces untrusted input (request bodies, model output, stored JSON) into a valid resume. */
export function normalizeResume(input) {
  const r = input && typeof input === 'object' ? input : {};
  const c = r.contact && typeof r.contact === 'object' ? r.contact : {};
  const seenSkills = new Set();
  const out = {
    contact: {
      fullName: cleanText(c.fullName, 120), email: cleanText(c.email, 200), phone: cleanText(c.phone, 60),
      location: cleanText(c.location, 200), linkedin: cleanUrl(c.linkedin), website: cleanUrl(c.website),
    },
    headline: cleanText(r.headline, 200),
    summary: cleanText(r.summary, 4000, true),
    experiences: cleanItems(r.experiences, 30, (x) => ({
      company: cleanText(x.company, 200), title: cleanText(x.title, 200), location: cleanText(x.location, 200),
      startDate: cleanText(x.startDate, 40), endDate: cleanText(x.endDate, 40), isCurrent: x.isCurrent === true,
      responsibilities: cleanList(x.responsibilities, 30, 600), achievements: cleanList(x.achievements, 30, 600),
    })),
    projects: cleanItems(r.projects, 30, (x) => ({
      name: cleanText(x.name, 200), role: cleanText(x.role, 200), url: cleanUrl(x.url),
      description: cleanText(x.description, 2000), technologies: cleanList(x.technologies, 30, 80),
      bullets: cleanList(x.bullets, 20, 600),
    })),
    skills: cleanItems(r.skills, 120, (x) => ({
      name: cleanText(x.name, 100), category: x.category === 'soft' ? 'soft' : 'technical',
    })).filter((s) => {
      const key = s.name.toLowerCase();
      if (!key || seenSkills.has(key)) return false;
      seenSkills.add(key);
      return true;
    }),
    education: cleanItems(r.education, 20, (x) => ({
      institution: cleanText(x.institution, 200), degree: cleanText(x.degree, 200), field: cleanText(x.field, 200),
      startDate: cleanText(x.startDate, 40), endDate: cleanText(x.endDate, 40), details: cleanText(x.details, 1000),
    })),
    certifications: cleanItems(r.certifications, 40, (x) => ({
      name: cleanText(x.name, 200), issuer: cleanText(x.issuer, 200), issueDate: cleanText(x.issueDate, 40),
      expiryDate: cleanText(x.expiryDate, 40), url: cleanUrl(x.url),
    })),
    customSections: cleanItems(r.customSections, 10, (x) => ({
      title: cleanText(x.title, 100) || 'Additional Information', items: cleanList(x.items, 30, 600),
    })),
  };
  const valid = new Set([...DEFAULT_SECTION_ORDER, ...out.customSections.map((s) => `custom:${s.id}`)]);
  const order = [...new Set(Array.isArray(r.sectionOrder) ? r.sectionOrder : DEFAULT_SECTION_ORDER)].filter((k) => valid.has(k));
  // A custom section is only removable by deleting it, so it always has a place in the order.
  for (const s of out.customSections) if (!order.includes(`custom:${s.id}`)) order.push(`custom:${s.id}`);
  out.sectionOrder = order;
  return out;
}

export const emptyResume = () => normalizeResume({});

export const isResumeEmpty = (r) =>
  !r || !(r.summary || r.experiences.length || r.projects.length || r.skills.length || r.education.length);

export function sectionTitle(resume, key) {
  if (STANDARD_SECTIONS[key]) return STANDARD_SECTIONS[key];
  return resume.customSections.find((s) => `custom:${s.id}` === key)?.title ?? 'Section';
}

export function dateRange(item) {
  const end = item.isCurrent ? 'Present' : item.endDate;
  return [item.startDate, end].filter(Boolean).join(' – ');
}

/** Flat lines of the resume's visible content. Hidden sections are left out. */
export function resumeLines(resume) {
  const lines = [];
  const add = (section, text) => { if (text) lines.push({ section, text }); };
  add('headline', resume.headline);
  for (const key of resume.sectionOrder) {
    if (key === 'summary') add(key, resume.summary);
    else if (key === 'experience') for (const e of resume.experiences) {
      add(key, e.title);
      for (const b of [...e.responsibilities, ...e.achievements]) add(key, b);
    } else if (key === 'projects') for (const p of resume.projects) {
      add(key, [p.name, p.role].filter(Boolean).join(' '));
      add(key, p.description);
      add(key, p.technologies.join(', '));
      for (const b of p.bullets) add(key, b);
    } else if (key === 'skills') for (const s of resume.skills) add(key, s.name);
    else if (key === 'education') for (const e of resume.education) add(key, [e.degree, e.field, e.institution, e.details].filter(Boolean).join(', '));
    else if (key === 'certifications') for (const c of resume.certifications) add(key, [c.name, c.issuer].filter(Boolean).join(', '));
    else {
      const s = resume.customSections.find((x) => `custom:${x.id}` === key);
      for (const i of s?.items ?? []) add(key, i);
    }
  }
  return lines;
}

/** Everything in the resume as evidence, including sections hidden from the output. */
export const resumeEvidence = (resume) =>
  resumeLines({ ...resume, sectionOrder: [...DEFAULT_SECTION_ORDER, ...resume.customSections.map((s) => `custom:${s.id}`)] })
    .map((l) => l.text).join('\n');
