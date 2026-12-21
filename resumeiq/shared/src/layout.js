import { dateRange, sectionTitle } from './resume.js';

// Templates are data. The browser preview, the PDF writer and the DOCX writer
// all consume buildLayout() plus these tokens, so the three always agree.
// Sizes are points; colours are hex without '#'.
export const TEMPLATES = {
  classic: {
    id: 'classic', name: 'ATS Classic',
    description: 'Single column, minimal typography and standard headings. The safest choice for online portals.',
    font: 'helvetica', base: 10, lineHeight: 1.38, nameSize: 18, nameAlign: 'left', headingSize: 11,
    headingCase: 'upper', headingRule: true, text: '1A1A1A', muted: '444444', accent: '1A1A1A', nameColor: '1A1A1A',
    margin: 54, sectionGap: 12, order: null, bulletOrder: 'responsibilities',
  },
  modern: {
    id: 'modern', name: 'Modern Professional',
    description: 'Contemporary spacing with a green section hierarchy. Suits design, analytics and product roles.',
    font: 'helvetica', base: 10, lineHeight: 1.48, nameSize: 24, nameAlign: 'left', headingSize: 12.5,
    headingCase: 'title', headingRule: false, text: '1B2440', muted: '55607A', accent: '3B5249', nameColor: '3B5249',
    margin: 50, sectionGap: 16, order: null, bulletOrder: 'responsibilities',
  },
  executive: {
    id: 'executive', name: 'Executive',
    description: 'Serif, centred and achievement-first: results are listed ahead of responsibilities in each role.',
    font: 'times', base: 11, lineHeight: 1.36, nameSize: 24, nameAlign: 'center', headingSize: 12.5,
    headingCase: 'upper', headingRule: true, text: '221A1F', muted: '55494F', accent: '34252F', nameColor: '34252F',
    margin: 58, sectionGap: 14, order: ['summary', 'experience'], bulletOrder: 'achievements',
  },
  technical: {
    id: 'technical', name: 'Technical',
    description: 'Skills lead, followed by projects with their stack and a structured employment history.',
    font: 'helvetica', base: 9.5, lineHeight: 1.4, nameSize: 19, nameAlign: 'left', headingSize: 11,
    headingCase: 'title', headingRule: true, text: '1B2440', muted: '4C566E', accent: '3B5249', nameColor: '1B2440',
    margin: 48, sectionGap: 11, order: ['summary', 'skills', 'projects', 'experience'], bulletOrder: 'responsibilities',
  },
};
export const getTemplate = (id) => TEMPLATES[id] ?? TEMPLATES.classic;
export const isTemplate = (id) => Object.hasOwn(TEMPLATES, id);

/** Section order a template starts with. Applied when a template is picked, then the user's to change. */
export function templateSectionOrder(templateId, order) {
  const lead = (getTemplate(templateId).order ?? []).filter((k) => order.includes(k));
  return [...lead, ...order.filter((k) => !lead.includes(k))];
}

/**
 * Turns a resume into renderer-independent blocks:
 * name | headline | contact | heading | para | entry | meta | bullet
 */
export function buildLayout(resume, templateId) {
  const t = getTemplate(templateId);
  const blocks = [];
  const push = (type, props) => blocks.push({ type, ...props });
  const c = resume.contact;

  if (c.fullName) push('name', { text: c.fullName });
  if (resume.headline) push('headline', { text: resume.headline });
  const contact = [c.email, c.phone, c.location, c.linkedin, c.website].filter(Boolean);
  if (contact.length) push('contact', { text: contact.join('  |  ') });

  for (const key of resume.sectionOrder) {
    const start = blocks.length;
    if (key === 'summary') {
      for (const p of resume.summary.split(/\n+/)) if (p.trim()) push('para', { text: p.trim() });
    } else if (key === 'experience') {
      for (const e of resume.experiences) {
        push('entry', { title: e.title || e.company, subtitle: e.title ? [e.company, e.location].filter(Boolean).join(', ') : e.location, right: dateRange(e) });
        const lists = t.bulletOrder === 'achievements' ? [e.achievements, e.responsibilities] : [e.responsibilities, e.achievements];
        for (const b of lists.flat()) push('bullet', { text: b });
      }
    } else if (key === 'projects') {
      for (const p of resume.projects) {
        push('entry', { title: p.name || p.role, subtitle: [p.name ? p.role : '', p.url].filter(Boolean).join('  |  '), right: '' });
        if (p.technologies.length) push('meta', { label: 'Technologies', text: p.technologies.join(', ') });
        if (p.description) push('para', { text: p.description });
        for (const b of p.bullets) push('bullet', { text: b });
      }
    } else if (key === 'skills') {
      const by = (cat) => resume.skills.filter((s) => s.category === cat).map((s) => s.name).join(', ');
      const tech = by('technical');
      const soft = by('soft');
      if (tech) push('meta', { label: 'Technical', text: tech });
      if (soft) push('meta', { label: 'Professional', text: soft });
    } else if (key === 'education') {
      for (const e of resume.education) {
        const degree = [e.degree, e.field].filter(Boolean).join(', ');
        push('entry', { title: degree || e.institution, subtitle: degree ? e.institution : '', right: dateRange(e) });
        if (e.details) push('para', { text: e.details });
      }
    } else if (key === 'certifications') {
      for (const x of resume.certifications) {
        const when = [x.issueDate, x.expiryDate && `expires ${x.expiryDate}`].filter(Boolean).join(', ');
        push('bullet', { text: [x.name, x.issuer, when, x.url].filter(Boolean).join(' – ') });
      }
    } else {
      const s = resume.customSections.find((x) => `custom:${x.id}` === key);
      for (const i of s?.items ?? []) push('bullet', { text: i });
    }
    if (blocks.length > start) {
      const title = sectionTitle(resume, key);
      blocks.splice(start, 0, { type: 'heading', key, text: t.headingCase === 'upper' ? title.toUpperCase() : title });
    }
  }
  return { template: t, blocks };
}
