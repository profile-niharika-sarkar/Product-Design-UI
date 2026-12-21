import { describe, expect, it, vi } from 'vitest';
import { analysis, master } from '../../shared/test/fixtures.js';
import { analyseJobDescription, extractMasterResume, generateTailoredResume } from '../src/ai/index.js';
import { aiConfigured } from '../src/ai/client.js';
import { normalizeAnalysis } from '@resumeiq/shared';

vi.spyOn(console, 'error').mockImplementation(() => {});
const job = { jobTitle: 'QA', company: 'Fabrikam', description: 'x' };
/** A stand-in for the Workers AI binding that plays back replies in order. */
function envWith(...replies) {
  const calls = [];
  return {
    calls, WORKERS_AI_MODEL: '@cf/test',
    AI: { run: async (model, input) => { calls.push({ model, input }); const r = replies.shift(); if (r instanceof Error) throw r; return r; } },
  };
}
const usage = { prompt_tokens: 10, completion_tokens: 5 };
const code = (p) => p.then(() => 'resolved', (e) => e.code);

describe('Workers AI provider', () => {
  it('is the default and needs no key', () => {
    expect(aiConfigured({ AI: {} })).toBe(true);
    expect(aiConfigured({})).toBe(false);
    expect(aiConfigured({ AI: {}, AI_PROVIDER: 'openai' })).toBe(false);
  });
  it('accepts an object, a JSON string, fenced text and the chat-completions shape', async () => {
    const text = JSON.stringify(analysis);
    for (const out of [{ response: analysis }, { response: text }, { response: `Here you go:\n\`\`\`json\n${text}\n\`\`\`` }, { choices: [{ message: { content: text } }] }]) {
      const env = envWith({ ...out, usage });
      const r = await analyseJobDescription(env, job);
      expect(r.analysis).toEqual(normalizeAnalysis(analysis));
      expect(r.usage).toEqual({ input: 10, output: 5 });
      expect(env.calls[0].input.max_tokens).toBeGreaterThan(256);
    }
  });
  it('repairs replies that stray from the schema', async () => {
    const { analysis: a } = await analyseJobDescription(envWith({ response: { requiredSkills: 'Selenium', minYearsExperience: '4+', seniority: 'N/A', atsKeywords: null, extra: 1 } }), job);
    expect(a).toMatchObject({ requiredSkills: ['Selenium'], minYearsExperience: 4, seniority: '', atsKeywords: [] });
    const { resume } = await extractMasterResume(envWith({ response: { contact: null, summary: 'Hi', skills: ['x', { name: 'Java' }], experiences: { company: 'Acme', isCurrent: 'true' } } }), 'Hi Acme Java');
    expect(resume.skills.map((s) => s.name)).toEqual(['Java']);
    expect(resume.experiences[0]).toMatchObject({ company: 'Acme', isCurrent: true });
  });
  it('still removes fabricated content, and tolerates malformed bullets', async () => {
    const env = envWith({ response: { summary: 'QA engineer with 20 years at Google.', skills: ['Selenium', 'Kubernetes'], experiences: [{ ref: 'e1', bullets: ['loose text', { text: 'Cut regression time by 95%', sourceIds: 'e1.3' }] }, { ref: 'e3', include: 'false' }] } });
    const { resume } = await generateTailoredResume(env, { master, job, analysis: normalizeAnalysis(analysis), careerProfile: 'general', confirmed: [] });
    expect(resume.summary).toBe(master.summary);
    expect(resume.experiences.map((e) => e.company)).toEqual(['Northwind Retail', 'Contoso Labs']);
    expect(resume.experiences[0].achievements).toEqual(master.experiences[0].achievements);
    expect(resume.skills.map((s) => s.name)).not.toContain('Kubernetes');
  });
  it('retries capacity errors and one unreadable reply, counting tokens for both', async () => {
    const env = envWith(new Error('3040: No more data centers'), { response: 'sorry', usage }, { response: analysis, usage });
    expect((await analyseJobDescription(env, job)).usage).toEqual({ input: 20, output: 10 });
    expect(await code(analyseJobDescription(envWith({ response: 'no' }, { response: 'no' }), job))).toBe('ai_error');
  });
  it('explains the shared daily allowance without retrying', async () => {
    const env = envWith(new Error('3036: you have used up your daily free allocation of 10,000 neurons'));
    expect(await code(analyseJobDescription(env, job))).toBe('ai_allowance_used');
    expect(env.calls).toHaveLength(1);
  });
  it('refuses input that cannot fit and reports truncated output', async () => {
    const env = envWith();
    expect(await code(extractMasterResume(env, 'x'.repeat(70000)))).toBe('ai_too_long');
    expect(env.calls).toHaveLength(0);
    expect(await code(analyseJobDescription(envWith({ response: '{"overview": "a', usage: { completion_tokens: 4000 } }), job))).toBe('ai_too_long');
  });
});
