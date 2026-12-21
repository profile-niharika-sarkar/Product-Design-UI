import { strFromU8, unzipSync } from 'fflate';
import { cleanText, FILE_TYPES, LIMITS } from '@resumeiq/shared';
import { ApiError, badRequest } from './errors.js';

const unsupported = () => new ApiError(415, 'unsupported_file', 'Upload a PDF, DOCX or TXT file.');

/** Identifies a file from its bytes. The name and declared type are not trusted. */
export function sniffType(bytes) {
  const head = strFromU8(bytes.subarray(0, 5), true);
  if (head === '%PDF-') return 'pdf';
  if (head.startsWith('PK\u0003\u0004')) return 'docx';
  if (!bytes.subarray(0, 8192).includes(0)) return 'txt';
  return null;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decodeXml = (s) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, hex, dec, name) => {
  if (name) return ENTITIES[name] ?? m;
  const n = hex ? parseInt(hex, 16) : +dec;
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});

export function docxToText(bytes) {
  let parts;
  try {
    parts = unzipSync(bytes, {
      filter: (f) => {
        if (!/^word\/(document|header\d*)\.xml$/.test(f.name)) return false;
        if (f.originalSize > 8 * 1024 * 1024) throw badRequest('This document is too large to read.');
        return true;
      },
    });
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw badRequest('This Word document appears to be damaged.');
  }
  if (!parts['word/document.xml']) throw unsupported();
  const read = (name) => {
    const xml = strFromU8(parts[name]).replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '');
    let out = '';
    for (const m of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)\b[^>]*\/>|<\/w:p>/g)) {
      out += m[1] !== undefined ? decodeXml(m[1]) : m[2] === 'tab' ? '\t' : '\n';
    }
    return out;
  };
  return Object.keys(parts).sort((a, b) => b.localeCompare(a)).map(read).join('\n');
}

/**
 * Reads an uploaded document. PDF text arrives with the upload: the browser
 * extracts it, because PDF parsing does not fit the Workers Free CPU allowance.
 */
export async function readDocument(form, { maxChars = LIMITS.resumeTextChars } = {}) {
  const file = form.get('file');
  if (!file || typeof file === 'string') throw badRequest('Attach a file.');
  if (file.size > LIMITS.fileBytes) throw new ApiError(413, 'file_too_large', 'The file is larger than 4 MB.');
  if (!file.size) throw badRequest('The file is empty.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffType(bytes);
  if (!type) throw unsupported();

  let raw;
  if (type === 'docx') raw = docxToText(bytes);
  else if (type === 'txt') raw = new TextDecoder().decode(bytes);
  else {
    raw = form.get('extractedText');
    if (typeof raw !== 'string') throw badRequest('Send the PDF text in "extractedText" along with the file.');
  }
  const value = cleanText(raw.replace(/\n{3,}/g, '\n\n'), maxChars + 1, true);
  if (value.length < 40) {
    throw new ApiError(422, 'no_text', type === 'pdf'
      ? 'No selectable text was found. This looks like a scanned PDF: upload a DOCX or a text-based PDF.'
      : 'The file contains almost no text.');
  }
  if (value.length > maxChars) throw new ApiError(413, 'text_too_long', `The document is too long. The limit is ${maxChars.toLocaleString('en')} characters.`);
  return { bytes, type, mime: FILE_TYPES[type], text: value, name: cleanText(file.name, 150) || `document.${type}` };
}
