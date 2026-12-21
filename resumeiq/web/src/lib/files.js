import { LIMITS } from '@resumeiq/shared';
import { api, RequestError } from './api.js';

/** Extracts text in the browser; the API's free tier has too little CPU time for PDF parsing. */
async function pdfText(file) {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= Math.min(doc.numPages, 15); i += 1) {
      const { items } = await (await doc.getPage(i)).getTextContent();
      let out = '';
      let lastY = null;
      for (const it of items) {
        const y = it.transform?.[5];
        if (lastY !== null && it.str && Math.abs(y - lastY) > 2 && !out.endsWith('\n')) out += '\n';
        out += it.str + (it.hasEOL ? '\n' : '');
        if (it.str) lastY = y;
      }
      pages.push(out);
    }
    return pages.join('\n');
  } catch (e) {
    throw new RequestError(e.name === 'PasswordException' ? 'This PDF is password protected. Remove the password and try again.' : 'This PDF could not be read. Try a DOCX or TXT file.', 'bad_pdf');
  } finally { task.destroy(); }
}

const isPdf = async (file) => new TextDecoder().decode(await file.slice(0, 5).arrayBuffer()) === '%PDF-';
function check(file) {
  if (!/\.(pdf|docx|txt)$/i.test(file.name)) throw new RequestError('Choose a PDF, DOCX or TXT file.', 'bad_type');
  if (file.size > LIMITS.fileBytes) throw new RequestError('The file is larger than 4 MB.', 'too_large');
}

export async function uploadResume(file) {
  check(file);
  const form = new FormData();
  form.append('file', file);
  if (await isPdf(file)) form.append('extractedText', await pdfText(file));
  return api.post('/resume/upload', form);
}

export async function readJobDocument(file) {
  check(file);
  const form = new FormData();
  form.append('file', file);
  if (await isPdf(file)) form.append('extractedText', await pdfText(file));
  return (await api.post('/document/extract', form)).text;
}
