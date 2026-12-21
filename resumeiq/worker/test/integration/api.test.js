import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { buildLayout } from '@resumeiq/shared';
import { analysis, master } from '../../../shared/test/fixtures.js';
import { renderDocx } from '../../src/export/docx.js';
import { API, model, signUp, startModel, startWorker, supabaseEnv } from './harness.js';

let sb; let worker; let server; let alice; let bob; let resumeId; let saved;
const job = { jobTitle: 'Senior QA Engineer', company: 'Fabrikam', url: 'https://example.com/jobs/1', description: 'We need a QA engineer with Selenium, Java and API testing experience. Cypress is a plus. Kubernetes required. Bachelor degree.' };
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

beforeAll(async () => {
  sb = supabaseEnv();
  server = await startModel();
  worker = await startWorker(sb);
  [alice, bob] = await Promise.all([signUp(sb, 'alice'), signUp(sb, 'bob')]);
  model.reply = {
    master_resume: { ...master, contact: { ...master.contact, phone: '+1 000 invented' } },
    job_analysis: analysis,
    tailored_resume: (b) => {
      const input = JSON.parse(b.messages[1].content);
      return {
        summary: 'QA engineer covering Selenium and API testing for retail platforms.',
        experiences: input.profile.experiences.map((e) => ({
          ref: e.ref, include: e.ref !== 'e3',
          bullets: e.ref === 'e1' ? [
            { text: 'Automated regression checks with Selenium scripts in Java', sourceIds: ['e1.2'] },
            { text: 'Reduced regression time by 90% with Cypress on Kubernetes', sourceIds: ['e1.3'] },
          ] : [],
        })),
        projects: [], skills: ['Selenium', 'Java', 'Kubernetes', 'Postman'],
      };
    },
    summary: { text: 'QA engineer experienced in web and API testing with Selenium and Java.' },
    bullets: { bullets: [{ text: 'Logged defects in Jira while running manual test cycles', sourceIds: ['e1.1'] }] },
  };
}, 60000);
afterAll(() => { worker?.stop(); server?.close(); });

const file = (bytes, name, extra = {}) => {
  const f = new FormData();
  f.append('file', new File([bytes], name));
  for (const [k, v] of Object.entries(extra)) f.append(k, v);
  return f;
};

describe('access', () => {
  it('rejects missing, malformed and forged tokens', async () => {
    expect((await fetch(`${API}/api/resumes`)).status).toBe(401);
    expect((await alice.call('GET', '/resumes', undefined, { Authorization: 'Bearer x' })).status).toBe(401);
    const [h, p] = alice.token.split('.');
    expect((await alice.call('GET', '/resumes', undefined, { Authorization: `Bearer ${h}.${p}.${'A'.repeat(43)}` })).status).toBe(401);
    // The publishable key is a valid credential but not a user.
    expect((await alice.call('GET', '/resumes', undefined, { Authorization: `Bearer ${sb.ANON_KEY}` })).status).toBe(401);
  });
  it('sends CORS headers only to allowed origins', async () => {
    const preflight = (o) => fetch(`${API}/api/resumes`, { method: 'OPTIONS', headers: { Origin: o, 'Access-Control-Request-Method': 'GET' } });
    expect((await preflight('http://localhost:5173')).headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect((await preflight('https://evil.example')).headers.get('access-control-allow-origin')).toBe(null);
  });
});

describe('master resume', () => {
  it('starts empty', async () => {
    expect((await alice.call('GET', '/resume/master')).body.resume).toBe(null);
    expect((await alice.call('POST', '/resume/export/pdf', { source: 'master' })).status).toBe(409);
  });
  it('extracts a DOCX into a draft without saving it, and flags values not in the file', async () => {
    const docx = renderDocx(buildLayout(master, 'classic'));
    const r = await alice.call('POST', '/resume/upload', file(docx, 'cv.docx'));
    expect(r.status).toBe(200);
    expect(r.body.draft.experiences).toHaveLength(3);
    expect(r.body.unverified).toEqual(['+1 000 invented']);
    const sent = model.calls.at(-1).body;
    expect(sent.messages[1].content).toContain('Reduced regression time by 40%');
    expect((await alice.call('GET', '/resume/master')).body.resume).toBe(null);
    const put = await alice.call('PUT', '/resume/master', { resume: master, sourceFile: r.body.sourceFile });
    expect(put.status).toBe(200);
    expect(put.body.resume).toEqual(master);
    expect(put.body.sourceFile.name).toBe('cv.docx');
    const f = await alice.call('GET', `/files/master-resumes/${r.body.sourceFile.path}`);
    expect(f.body).toEqual(docx);
  });
  it('rejects bad files before spending an AI call', async () => {
    const before = model.calls.length;
    const up = async (...a) => (await alice.call('POST', '/resume/upload', file(...a))).status;
    expect(await up(new Uint8Array([0x4d, 0x5a, 0, 0, 1, 2]), 'cv.pdf')).toBe(415);
    expect(await up(new Uint8Array(0), 'cv.txt')).toBe(400);
    expect(await up(new Uint8Array(4.5 * 1024 * 1024).fill(65), 'cv.txt')).toBe(413);
    expect(await up('%PDF-1.7 ...', 'cv.pdf')).toBe(400);
    expect(await up('%PDF-1.7 ...', 'cv.pdf', { extractedText: '  ' })).toBe(422);
    expect(await up('PK\u0003\u0004garbage', 'cv.docx')).toBe(400);
    expect(model.calls.length).toBe(before);
  });
  it('saves edits, reordering and deletions exactly, and survives a repeat save', async () => {
    const r = structuredClone(master);
    r.skills.reverse();
    r.experiences.splice(2, 1);
    r.sectionOrder = ['skills', 'experience', 'summary', 'education'];
    await alice.call('PUT', '/resume/master', { resume: r });
    expect((await alice.call('PUT', '/resume/master', { resume: r })).body.resume).toEqual(r);
    expect((await alice.call('PUT', '/resume/master', { resume: master })).body.resume).toEqual(master);
  });
});

describe('tailoring', () => {
  let draft;
  it('analyses a job and matches it to the profile', async () => {
    const r = await alice.call('POST', '/job/analyze', job);
    expect(r.body.match.required.missing).toContain('Kubernetes');
    expect(r.body.match.required.matched).toContain('Selenium');
    expect((await alice.call('POST', '/job/analyze', { ...job, description: 'short' })).status).toBe(400);
    expect((await alice.call('POST', '/job/analyze', { ...job, url: 'javascript:alert(1)' })).status).toBe(400);
  });
  it('generates a draft with fabricated content removed and saves nothing', async () => {
    const before = model.calls.length;
    const r = await alice.call('POST', '/resume/generate', { job: { ...job, analysis }, careerProfile: 'qa-engineer', template: 'technical' });
    expect(r.status).toBe(200);
    expect(model.calls.length - before).toBe(1); // the supplied analysis is reused
    const text = JSON.stringify(r.body.draft);
    expect(text).toContain('Automated regression checks with Selenium');
    expect(text).toContain('Reduced regression time by 40%');
    for (const bad of ['90%', 'Cypress', 'Kubernetes']) expect(text).not.toContain(bad);
    expect(r.body.omitted[0].label).toContain('Barista');
    expect(r.body.ats.overall).toBeGreaterThan(0);
    expect((await alice.call('GET', '/resumes')).body.resumes).toEqual([]);
    draft = r.body;
  });
  it('saves an approved draft with a version, analysis, job and application, leaving the master alone', async () => {
    const r = await alice.call('POST', '/resumes', { job: { ...job, analysis }, content: draft.draft, name: 'Fabrikam QA', template: 'technical', careerProfile: 'qa-engineer' });
    expect(r.status).toBe(201);
    resumeId = r.body.id;
    const d = (await alice.call('GET', '/dashboard')).body;
    expect(d.stats).toMatchObject({ totalResumes: 1, totalApplications: 1, savedVersions: 1, averageAtsScore: draft.ats.overall });
    expect(d.applications[0]).toMatchObject({ company: 'Fabrikam', resumeName: 'Fabrikam QA', atsScore: draft.ats.overall, status: 'saved' });
    expect(d.jobs).toHaveLength(1);
    expect((await alice.call('GET', '/resume/master')).body.resume).toEqual(master);
  });
  it('autosaves with a revision check', async () => {
    saved = (await alice.call('GET', `/resume/${resumeId}`)).body;
    const content = { ...saved.content, summary: 'Edited by hand.' };
    const ok = await alice.call('PUT', `/resume/${resumeId}`, { revision: saved.revision, content });
    expect(ok.body.revision).toBe(saved.revision + 1);
    const stale = await alice.call('PUT', `/resume/${resumeId}`, { revision: saved.revision, name: 'x' });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('stale_revision');
  });
  it('versions, restores and duplicates', async () => {
    const v = (await alice.call('POST', `/resume/${resumeId}/versions`, { label: 'Hand edit' })).body;
    expect(v.number).toBe(2);
    const list = (await alice.call('GET', `/resume/${resumeId}/versions`)).body.versions;
    const r = await alice.call('POST', `/resume/${resumeId}/restore`, { versionId: list.at(-1).id, revision: saved.revision + 1 });
    expect(r.body.content).toEqual(saved.content);
    expect((await alice.call('GET', `/resume/${resumeId}/versions`)).body.versions).toHaveLength(3);
    const copy = (await alice.call('POST', `/resume/${resumeId}/duplicate`)).body.id;
    expect((await alice.call('GET', `/resume/${copy}`)).body.name).toBe('Fabrikam QA (copy)');
    expect((await alice.call('GET', '/applications')).body.applications).toHaveLength(1);
    expect((await alice.call('DELETE', `/resume/${copy}`)).status).toBe(204);
  });
  it('regenerates sections as proposals only', async () => {
    const s = await alice.call('POST', `/resume/${resumeId}/regenerate`, { section: 'summary' });
    expect(s.body.proposal).toContain('Selenium and Java');
    const e = await alice.call('POST', `/resume/${resumeId}/regenerate`, { section: 'experience', itemId: master.experiences[1].id, request: 'shorter' });
    expect(e.body.proposal.responsibilities).toEqual(['Logged defects in Jira while running manual test cycles']);
    expect((await alice.call('GET', `/resume/${resumeId}`)).body.content).toEqual(saved.content);
    expect((await alice.call('POST', `/resume/${resumeId}/regenerate`, { section: 'experience', itemId: crypto.randomUUID() })).status).toBe(409);
  });
  it('scores on demand and stores the analysis', async () => {
    const r = await alice.call('POST', '/resume/ats-score', { resumeId });
    expect(r.body.ats.disclaimer).toContain('estimate');
    expect(r.body.factCheck).toEqual([]);
    expect((await alice.call('GET', `/resume/${resumeId}/analyses`)).body.analyses).toHaveLength(2);
  });
});

describe('exports', () => {
  it.each([['resume', () => ({ resumeId })], ['master', () => ({ template: 'executive' })], ['ats', () => ({ resumeId })]])('exports %s as PDF and DOCX', async (source, extra) => {
    const pdf = await alice.call('POST', '/resume/export/pdf', { source, pageSize: 'letter', ...extra() });
    expect(pdf.status).toBe(200);
    expect(strFromU8(pdf.body.subarray(0, 5), true)).toBe('%PDF-');
    const docx = await alice.call('POST', '/resume/export/docx', { source, ...extra() });
    expect(strFromU8(unzipSync(docx.body)['word/document.xml'])).toContain(source === 'ats' ? 'ATS Compatibility Report' : 'Asha Verma');
    expect(docx.headers.get('content-disposition')).toMatch(/filename="[\w-]+\.docx"/);
  });
  it('keeps exports in private storage', async () => {
    await wait(500);
    const { files } = (await alice.call('GET', '/files')).body;
    expect(files.map((f) => f.label).sort()).toEqual(['ATS report: Fabrikam QA.docx', 'ATS report: Fabrikam QA.pdf', 'Fabrikam QA.docx', 'Fabrikam QA.pdf', 'Master resume.docx', 'Master resume.pdf', 'cv.docx'].sort());
    for (const p of ['public', 'authenticated']) {
      expect((await fetch(`${sb.API_URL}/storage/v1/object/${p}/generated-resumes/${alice.id}/${resumeId}.pdf`)).ok).toBe(false);
    }
  });
  it('explains when a script cannot be written to PDF', async () => {
    const current = (await alice.call('GET', `/resume/${resumeId}`)).body;
    await alice.call('PUT', `/resume/${resumeId}`, { revision: current.revision, content: { ...current.content, contact: { ...current.content.contact, fullName: 'आशा वर्मा' } } });
    const r = await alice.call('POST', '/resume/export/pdf', { resumeId });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe('unsupported_characters');
    expect((await alice.call('POST', '/resume/export/docx', { resumeId })).status).toBe(200);
  });
});

describe('isolation between users', () => {
  it('hides everything through the API', async () => {
    await bob.call('PUT', '/resume/master', { resume: { summary: 'Bob' } });
    expect((await bob.call('GET', `/resume/${resumeId}`)).status).toBe(404);
    expect((await bob.call('PUT', `/resume/${resumeId}`, { revision: 1, name: 'x' })).status).toBe(404);
    expect((await bob.call('DELETE', `/resume/${resumeId}`)).status).toBe(404);
    expect((await bob.call('POST', `/resume/${resumeId}/versions`, {})).status).toBe(404);
    expect((await bob.call('POST', '/resume/export/pdf', { resumeId })).status).toBe(404);
    expect((await bob.call('POST', '/applications', { jobTitle: 'x', resumeId })).status).toBe(400);
    expect((await bob.call('GET', '/dashboard')).body.stats.totalResumes).toBe(0);
  });
  it('hides everything when Supabase is called directly', async () => {
    const tables = ['master_resumes', 'work_experiences', 'education', 'skills', 'projects', 'certifications', 'job_descriptions', 'tailored_resumes', 'ats_analyses', 'resume_versions', 'applications', 'ai_usage'];
    for (const t of tables) {
      expect((await alice.direct('GET', `/rest/v1/${t}?select=id`).then((r) => r.json())).length, t).toBeGreaterThan(0);
      expect(await bob.direct('GET', `/rest/v1/${t}?user_id=eq.${alice.id}`).then((r) => r.json()), t).toEqual([]);
      expect((await fetch(`${sb.API_URL}/rest/v1/${t}?select=id`, { headers: { apikey: sb.PUBLISHABLE_KEY } })).ok, t).toBe(false);
    }
    expect(await bob.direct('GET', `/rest/v1/profiles?id=eq.${alice.id}`).then((r) => r.json())).toEqual([]);
    const steal = await bob.direct('POST', '/rest/v1/applications', { user_id: alice.id, job_title: 'x' });
    expect(steal.ok).toBe(false);
    const link = await bob.direct('POST', '/rest/v1/resume_versions', { resume_id: resumeId, version_number: 99, template: 'classic', content: {} });
    expect(link.ok).toBe(false);
    expect((await bob.direct('GET', `/storage/v1/object/authenticated/generated-resumes/${alice.id}/${resumeId}.pdf`)).ok).toBe(false);
    const list = await bob.direct('POST', '/storage/v1/object/list/generated-resumes', { prefix: `${alice.id}/` }).then((r) => r.json());
    expect(list).toEqual([]);
    const plant = await fetch(`${sb.API_URL}/storage/v1/object/generated-resumes/${alice.id}/x.pdf`, { method: 'POST', body: 'x', headers: { apikey: sb.PUBLISHABLE_KEY, Authorization: `Bearer ${bob.token}`, 'Content-Type': 'application/pdf' } });
    expect(plant.ok).toBe(false);
  });
  it('does not let users erase their AI usage', async () => {
    await alice.direct('DELETE', `/rest/v1/ai_usage?user_id=eq.${alice.id}`);
    expect((await alice.call('GET', '/profile')).body.ai.usedToday).toBeGreaterThan(0);
  });
});

describe('AI failures and limits', () => {
  it('retries transient errors, reports permanent ones, and enforces the daily quota', async () => {
    const carol = await signUp(sb, 'carol');
    model.failures = [{ status: 500 }, { status: 429 }];
    expect((await carol.call('POST', '/job/analyze', job)).status).toBe(200);
    model.failures = [{ status: 429, code: 'insufficient_quota' }];
    const n = model.calls.length;
    const r = await carol.call('POST', '/job/analyze', job);
    expect(r.body.error.code).toBe('ai_no_credit');
    expect(model.calls.length).toBe(n + 1);
    const rest = await Promise.all(Array.from({ length: 8 }, () => carol.call('POST', '/job/analyze', job)));
    expect(rest.filter((x) => x.status === 200)).toHaveLength(7); // the limit is 9 in this test
    expect(rest.find((x) => x.status !== 200).body.error.code).toBe('daily_limit');
    await wait(300);
    expect((await carol.call('GET', '/profile')).body.ai).toMatchObject({ usedToday: 9, tokensToday: 8 * 150 });
  });
});

describe('applications and account', () => {
  it('tracks applications', async () => {
    const a = (await alice.call('POST', '/applications', { jobTitle: 'Tester', company: 'Acme' })).body;
    const p = await alice.call('PATCH', `/applications/${a.id}`, { status: 'applied', appliedOn: '2026-02-03', notes: 'Sent' });
    expect(p.body).toMatchObject({ status: 'applied', appliedOn: '2026-02-03', notes: 'Sent' });
    expect((await alice.call('PATCH', `/applications/${a.id}`, { status: 'hired!' })).status).toBe(400);
    expect((await alice.call('PATCH', `/applications/${a.id}`, { appliedOn: '2026-02-31' })).status).toBe(400);
    expect((await alice.call('DELETE', `/applications/${a.id}`)).status).toBe(204);
  });
  it('keeps a resume scorable after its job description is deleted', async () => {
    const { jobs } = (await alice.call('GET', '/jobs')).body;
    expect((await alice.call('DELETE', `/jobs/${jobs[0].id}`)).status).toBe(204);
    expect((await alice.call('POST', '/resume/ats-score', { resumeId })).body.ats.overall).toBeGreaterThan(0);
  });
  it('deletes the account with its files and rows, and nobody else', async () => {
    expect((await alice.call('DELETE', '/account', {})).status).toBe(400);
    expect((await alice.call('DELETE', '/account', { confirm: 'DELETE' })).status).toBe(204);
    const admin = { apikey: sb.SECRET_KEY, Authorization: `Bearer ${sb.SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' };
    const rows = async (id) => (await fetch(`${sb.API_URL}/auth/v1/admin/users/${id}`, { headers: admin })).status;
    expect(await rows(alice.id)).toBe(404);
    expect(await rows(bob.id)).toBe(200);
    const list = await fetch(`${sb.API_URL}/storage/v1/object/list/master-resumes`, { method: 'POST', headers: admin, body: JSON.stringify({ prefix: `${alice.id}/` }) }).then((r) => r.json());
    expect(list).toEqual([]);
  });
});
