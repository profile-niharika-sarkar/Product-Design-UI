import { cleanText, isUuid, LIMITS, normalizeAnalysis } from '@resumeiq/shared';
import { badRequest } from './errors.js';

export async function readJson(c) {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('Send a JSON object.');
  return body;
}

export function uuidParam(c, name = 'id') {
  const v = c.req.param(name);
  if (!isUuid(v)) throw badRequest('That identifier is not valid.');
  return v;
}

export function text(value, label, { max = 200, min = 0, multiline = false } = {}) {
  if (value !== undefined && value !== null && typeof value !== 'string') throw badRequest(`${label} must be text.`);
  if ((value ?? '').length > max) throw badRequest(`${label} is too long. The limit is ${max.toLocaleString('en')} characters.`);
  const s = cleanText(value ?? '', max, multiline);
  if (s.length < min) throw badRequest(min === 1 ? `${label} is required.` : `${label} is too short. Add at least ${min} characters.`);
  return s;
}

export function oneOf(value, allowed, label) {
  if (!allowed.includes(value)) throw badRequest(`${label} is not valid.`);
  return value;
}

export function httpUrl(value) {
  const s = text(value, 'The URL', { max: 1000 });
  if (!s) return '';
  let u;
  try { u = new URL(s); } catch { throw badRequest('Enter a full URL starting with https://'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw badRequest('Enter a URL starting with https://');
  return u.href.length <= 1000 ? u.href : s;
}

export function jobInput(body, { withAnalysis = false } = {}) {
  return {
    jobTitle: text(body.jobTitle, 'Job title', { min: 1 }),
    company: text(body.company, 'Company name'),
    url: httpUrl(body.url),
    description: text(body.description, 'The job description', { max: LIMITS.jobTextChars, min: LIMITS.jobTextMin, multiline: true }),
    ...(withAnalysis && { analysis: body.analysis ? normalizeAnalysis(body.analysis) : null }),
  };
}

export function confirmedSkills(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 20) throw badRequest('Confirm at most 20 skills.');
  return value.map((s) => ({ name: text(s?.name, 'Skill name', { max: 80, min: 1 }), note: text(s?.note, 'Skill note', { max: 300 }) }));
}
