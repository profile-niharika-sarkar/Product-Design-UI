import { describe, expect, it } from 'vitest';
import * as S from '../src/index.js';
import { analysis, master } from './fixtures.js';

const A = S.normalizeAnalysis(analysis);
const run = (output, confirmed = []) =>
  S.applyTailoring(master, output, { analysis: A, confirmed, sources: S.encodeSources(master) });

describe('normalizeResume', () => {
  it('survives hostile input', () => {
    for (const x of [null, 5, 'x', [], { experiences: 'no', skills: [null, 3, { name: {} }], sectionOrder: 7 }]) {
      expect(S.normalizeResume(x).experiences).toEqual([]);
    }
  });
  it('strips control characters and script urls, dedupes skills and ids', () => {
    const id = crypto.randomUUID();
    const r = S.normalizeResume({ summary: 'a\u0000b\u0008', projects: [{ id, name: 'x', url: 'javascript:alert(1)' }, { id, name: 'y' }], skills: [{ name: 'Java' }, { name: 'java' }] });
    expect(r.summary).toBe('ab');
    expect(r.projects[0].url).toBe('');
    expect(r.projects[0].id).not.toBe(r.projects[1].id);
    expect(r.skills).toHaveLength(1);
  });
  it('is idempotent and keeps hidden sections hidden', () => {
    const r = S.normalizeResume({ ...master, sectionOrder: ['skills', 'summary', 'bogus'], customSections: [{ title: 'Awards', items: ['One'] }] });
    expect(r.sectionOrder).toEqual(['skills', 'summary', `custom:${r.customSections[0].id}`]);
    expect(S.normalizeResume(r)).toEqual(r);
  });
});

describe('terms', () => {
  const has = (t, line) => S.hasTerm(t, S.indexLines([line]));
  it('matches aliases, plurals and word forms', () => {
    expect(has('RESTful APIs', 'Tested REST APIs with Postman')).toBe(true);
    expect(has('JavaScript', 'JS and CSS')).toBe(true);
    expect(has('regression testing', 'Tested the regression pack')).toBe(true);
    expect(has('CI/CD', 'Built CI/CD pipelines')).toBe(true);
    expect(has('UI/UX', 'UI/UX design')).toBe(true);
  });
  it('does not confuse similar skills', () => {
    expect(has('Java', 'JavaScript')).toBe(false);
    expect(has('C++', 'C and C#')).toBe(false);
    expect(has('C#', 'C++')).toBe(false);
    expect(has('Go', 'good')).toBe(false);
  });
});

describe('dates', () => {
  it('parses formats and merges overlaps', () => {
    const e = (startDate, endDate) => ({ startDate, endDate, isCurrent: false });
    expect(S.yearsOfExperience([e('Jan 2020', 'Dec 2020'), e('06/2020', '2021-12')])).toBe(2);
    expect(S.yearsOfExperience([e('', '')])).toBe(null);
  });
});

describe('ATS score', () => {
  const now = new Date('2026-01-15');
  it('scores, lists gaps and is deterministic', () => {
    const r = S.calculateATSCompatibility(master, analysis, { master, now });
    expect(r).toEqual(S.calculateATSCompatibility(master, analysis, { master, now }));
    expect(r.overall).toBeGreaterThan(40);
    expect(r.overall).toBeLessThan(100);
    expect(r.gaps).toContain('Kubernetes');
    expect(r.gaps).toContain('Cypress');
    expect(r.categories.find((c) => c.id === 'education').score).toBe(100);
  });
  it('drops when relevant content is removed and points back to the master', () => {
    const cut = S.normalizeResume({ ...master, skills: [], experiences: master.experiences.slice(2) });
    const r = S.calculateATSCompatibility(cut, analysis, { master, now });
    expect(r.overall).toBeLessThan(S.calculateATSCompatibility(master, analysis, { master, now }).overall);
    expect(r.availableInMaster).toContain('Selenium');
  });
  it('ignores categories the job does not mention', () => {
    const r = S.calculateATSCompatibility(master, { requiredSkills: ['Selenium'] }, { now });
    expect(r.overall).toBe(100);
    expect(r.categories.find((c) => c.id === 'education').score).toBe(null);
    expect(S.calculateATSCompatibility(master, {}, { now }).overall).toBe(0);
  });
});

describe('fabrication guard', () => {
  const exp = (bullets, extra = {}) => ({ summary: '', skills: ['Selenium'], projects: [], experiences: [{ ref: 'e1', include: true, bullets }], ...extra });

  it('keeps a faithful rewrite', () => {
    const { resume, review } = run(exp([{ text: 'Cut regression time by 40% through automated smoke tests', sourceIds: ['e1.3'] }]));
    expect(resume.experiences[0].achievements).toEqual(['Cut regression time by 40% through automated smoke tests']);
    expect(review[0].status).toBe('ok');
  });
  it.each([
    ['invented metric', 'Reduced regression time by 65% by automating smoke tests'],
    ['number in words', 'Reduced regression time for twelve squads'],
    ['invented scale', 'Automated smoke tests used by thousands of shoppers'],
    ['tool from the job ad', 'Automated smoke tests with Cypress'],
    ['tool from nowhere', 'Automated smoke tests with TestCafe'],
    ['metric from another item', 'Automated smoke tests across 3 environments'],
  ])('restores the original for an %s', (_n, text) => {
    const { resume, review } = run(exp([{ text, sourceIds: ['e1.3'] }]));
    expect(review[0].status).toBe('blocked');
    expect(resume.experiences[0].achievements).toEqual(master.experiences[0].achievements);
  });
  it('removes lines with no source, or a source from another role', () => {
    const { resume, review } = run(exp([{ text: 'Did something', sourceIds: [] }, { text: 'Tested APIs', sourceIds: ['e2.2'] }]));
    expect(review.every((r) => r.status === 'blocked')).toBe(true);
    expect(resume.experiences[0]).toEqual(master.experiences[0]);
  });
  it('flags skills borrowed from another role and inflated seniority', () => {
    const { review } = run(exp([{ text: 'Led checkout test cases using Postman', sourceIds: ['e1.1'] }]));
    expect(review[0].status).toBe('review');
    expect(review[0].issues).toHaveLength(2);
  });
  it('never changes facts, whatever the model returns', () => {
    const { resume } = run(exp([], { experiences: [{ ref: 'e1', include: false, company: 'Google', title: 'CTO', startDate: '2001', bullets: [] }, { ref: 'e9', bullets: [{ text: 'x', sourceIds: ['e9.1'] }] }], education: [{ degree: 'PhD' }], certifications: [{ name: 'AWS' }] }));
    expect(resume.experiences.map((e) => [e.company, e.title, e.startDate, e.endDate])).toEqual(master.experiences.map((e) => [e.company, e.title, e.startDate, e.endDate]));
    expect(resume.education).toEqual(master.education);
    expect(resume.certifications).toEqual(master.certifications);
    expect(S.validateResumeContent(resume, master)).toEqual([]);
  });
  it('drops old irrelevant roles but not the two latest', () => {
    const { resume, omitted } = run(exp([], { experiences: ['e1', 'e2', 'e3'].map((ref) => ({ ref, include: false, bullets: [] })) }));
    expect(resume.experiences.map((e) => e.company)).toEqual(['Northwind Retail', 'Contoso Labs']);
    expect(omitted.map((o) => o.label)).toEqual(['Barista, Bean Cafe']);
  });
  it('only adds skills the user confirmed', () => {
    const { resume, review } = run(exp([], { skills: ['Selenium', 'Kubernetes'] }), [{ name: 'Cypress', note: '' }]);
    const names = resume.skills.map((s) => s.name);
    expect(names).toContain('Cypress');
    expect(names).not.toContain('Kubernetes');
    expect(names).not.toContain('Latte art');
    expect(names).toContain('Java');
    expect(review.some((r) => r.tailored === 'Kubernetes' && r.status === 'blocked')).toBe(true);
  });
  it('restores the summary when it claims unsupported things', () => {
    expect(run(exp([], { summary: 'QA engineer with 15 years in Kubernetes.' })).resume.summary).toBe(master.summary);
    expect(run(exp([], { summary: 'QA engineer focused on Selenium and API testing for retail.' })).resume.summary).toContain('Selenium');
  });
  it('lets the user switch a merged line back to the original lines and forward again', () => {
    const { resume, review } = run(exp([{ text: 'Wrote checkout test cases and Selenium scripts in Java', sourceIds: ['e1.1', 'e1.2'] }]));
    expect(review[0].status).toBe('ok');
    const back = S.applyReviewChoice(resume, review[0], true);
    expect(back.experiences[0].responsibilities).toEqual(master.experiences[0].responsibilities);
    expect(S.applyReviewChoice(back, review[0], false)).toEqual(resume);
  });
  it('does not mutate the master resume', () => {
    const before = structuredClone(master);
    const { resume } = run(exp([{ text: 'Cut regression time by 40%', sourceIds: ['e1.3'] }]));
    resume.experiences[0].achievements.push('x');
    expect(master).toEqual(before);
  });
  it('reports manual edits to facts', () => {
    const r = structuredClone(master);
    r.experiences[0].endDate = '2030';
    r.skills.push({ id: crypto.randomUUID(), name: 'Rust', category: 'technical' });
    expect(S.validateResumeContent(r, master)).toHaveLength(2);
  });
});

it('compares resumes by section', () => {
  const b = structuredClone(master);
  b.skills.pop();
  const d = S.compareResumes(master, b);
  expect(d.find((s) => s.section === 'Skills').onlyA).toEqual(['Communication']);
  expect(d.find((s) => s.section === 'Experience').onlyA).toEqual([]);
});
