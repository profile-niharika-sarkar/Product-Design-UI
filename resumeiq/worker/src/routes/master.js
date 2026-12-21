import { Hono } from 'hono';
import { isResumeEmpty, normalizeResume } from '@resumeiq/shared';
import { extractMasterResume } from '../ai/index.js';
import { assertAiConfigured } from '../ai/client.js';
import { badRequest } from '../lib/errors.js';
import { readDocument } from '../lib/files.js';
import { loadMaster } from '../lib/records.js';
import { readJson, text } from '../lib/validate.js';
import { withAi } from '../lib/ai.js';

export const master = new Hono();
const BUCKET = 'master-resumes';

// Stores the file and returns a structured draft. The profile only changes when the user saves the draft.
master.post('/resume/upload', async (c) => {
  assertAiConfigured(c.env);
  const doc = await readDocument(await c.req.formData().catch(() => { throw badRequest('Send the file as form data.'); }));
  const db = c.get('db');
  const { resume, unverified } = await withAi(c, 'extract_resume', () => extractMasterResume(c.env, doc.text));
  if (isResumeEmpty(resume)) throw badRequest('No resume content was recognised in this document.');
  const path = `${crypto.randomUUID()}.${doc.type}`;
  await db.putFile(BUCKET, path, doc.bytes, doc.mime);
  return c.json({ draft: resume, unverified, sourceFile: { path, name: doc.name } });
});

// Text of an uploaded job description. Nothing is stored.
master.post('/document/extract', async (c) => {
  const doc = await readDocument(await c.req.formData().catch(() => { throw badRequest('Send the file as form data.'); }), { maxChars: 15000 });
  return c.json({ text: doc.text });
});

master.get('/resume/master', async (c) => {
  const m = await loadMaster(c.get('db'));
  return c.json(m ?? { resume: null, sourceFile: null, updatedAt: null });
});

master.put('/resume/master', async (c) => {
  const body = await readJson(c);
  if (!body.resume || typeof body.resume !== 'object') throw badRequest('Send the profile in "resume".');
  const db = c.get('db');
  const resume = normalizeResume(body.resume);
  let source = {};
  if (body.sourceFile) {
    const path = text(body.sourceFile.path, 'File path', { max: 60, min: 1 });
    if (!/^[0-9a-f-]{36}\.(pdf|docx|txt)$/.test(path)) throw badRequest('The source file is not valid.');
    source = { sourceFilePath: path, sourceFileName: text(body.sourceFile.name, 'File name', { max: 150 }) };
  }
  await db.rpc('save_master_resume', { p: { ...resume, ...source } });
  if (source.sourceFilePath) {
    // Keep only the file this profile came from. Failure here is harmless.
    c.executionCtx.waitUntil(db.listFiles(BUCKET)
      .then((files) => db.deleteFiles(BUCKET, files.map((f) => f.name).filter((n) => n !== source.sourceFilePath)))
      .catch(() => {}));
  }
  return c.json(await loadMaster(db));
});
