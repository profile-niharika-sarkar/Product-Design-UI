import { dateRange } from './resume.js';

const sections = (r) => ({
  Headline: [r.headline].filter(Boolean),
  Summary: r.summary ? r.summary.split(/(?<=[.!?])\s+/) : [],
  Experience: r.experiences.flatMap((e) => {
    const role = [e.title, e.company].filter(Boolean).join(', ');
    return [`${role} (${dateRange(e)})`, ...[...e.responsibilities, ...e.achievements].map((b) => `${role}: ${b}`)];
  }),
  Projects: r.projects.flatMap((p) => [p.name, p.description, ...p.bullets.map((b) => `${p.name}: ${b}`)].filter(Boolean)),
  Skills: r.skills.map((s) => s.name),
  Education: r.education.map((e) => [e.degree, e.field, e.institution, dateRange(e)].filter(Boolean).join(', ')),
  Certifications: r.certifications.map((c) => [c.name, c.issuer].filter(Boolean).join(', ')),
  Additional: r.customSections.flatMap((s) => s.items.map((i) => `${s.title}: ${i}`)),
});

/** Section-by-section line differences between two resumes. */
export function compareResumes(a, b) {
  const x = sections(a);
  const y = sections(b);
  return Object.keys(x).map((name) => ({
    section: name,
    onlyA: x[name].filter((l) => !y[name].includes(l)),
    onlyB: y[name].filter((l) => !x[name].includes(l)),
    same: x[name].filter((l) => y[name].includes(l)),
  })).filter((s) => s.onlyA.length || s.onlyB.length || s.same.length);
}
