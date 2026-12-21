import { ApiError } from '../lib/errors.js';
import { WIDTHS } from './fontMetrics.js';

// Windows-1252 characters above 0x7f that are not at their Latin-1 position.
const CP1252 = '€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ';
const CODES = new Map([...CP1252].map((c, i) => [c, 128 + i]).filter(([c]) => c !== '\0'));
const FALLBACK = {
  ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ı: 'i', ħ: 'h', Ħ: 'H', ŋ: 'n', '−': '-', '‐': '-', '‑': '-', '‒': '–', '―': '—',
  '→': '->', '←': '<-', '≥': '>=', '≤': '<=', '≈': '~', '●': '•', '▪': '•', '◦': '•', '‣': '•', '′': "'", '″': '"', '₹': 'INR ', '\t': ' ',
};

/** Encodes text for the standard PDF fonts, as a string of byte values. */
export function toWinAnsi(text) {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    const cp = ch.codePointAt(0);
    if ((cp >= 32 && cp < 127) || (cp >= 160 && cp <= 255)) { out += ch; continue; }
    if (CODES.has(ch)) { out += String.fromCharCode(CODES.get(ch)); continue; }
    const plain = FALLBACK[ch] ?? ch.normalize('NFKD').replace(/\p{M}/gu, '');
    if ([...plain].every((c) => c.codePointAt(0) < 256 || CODES.has(c))) {
      out += [...plain].map((c) => (CODES.has(c) ? String.fromCharCode(CODES.get(c)) : c)).join('');
    } else if (/\p{L}|\p{N}/u.test(ch)) {
      throw new ApiError(422, 'unsupported_characters', `PDF export supports Latin characters only, and this resume contains “${ch}”. Export it as DOCX instead.`);
    }
  }
  return out;
}

export function textWidth(encoded, font, size) {
  const w = WIDTHS[font];
  let n = 0;
  for (let i = 0; i < encoded.length; i += 1) n += w[encoded.charCodeAt(i)];
  return (n * size) / 1000;
}

/**
 * Wraps styled runs [{ text, font }] into lines of [{ text, font, x }].
 * Words longer than the line, such as URLs, are split.
 */
export function wrap(runs, size, width) {
  const lines = [[]];
  let x = 0;
  const put = (text, font) => {
    const line = lines[lines.length - 1];
    const last = line[line.length - 1];
    if (last && last.font === font) last.text += text; else line.push({ text, font, x });
    x += textWidth(text, font, size);
  };
  const newLine = () => { lines.push([]); x = 0; };
  for (const { text, font } of runs) {
    for (const token of text.match(/ +|[^ ]+/g) ?? []) {
      const w = textWidth(token, font, size);
      if (token[0] === ' ') { if (x > 0) put(token, font); continue; }
      if (x + w <= width) { put(token, font); continue; }
      if (x > 0) newLine();
      if (w <= width) { put(token, font); continue; }
      for (const ch of token) {
        if (x + textWidth(ch, font, size) > width && x > 0) newLine();
        put(ch, font);
      }
    }
  }
  return lines.map((l) => {
    const last = l[l.length - 1];
    if (last) last.text = last.text.trimEnd();
    return l;
  }).filter((l) => l.some((r) => r.text));
}
export const lineWidth = (line, size) => {
  const last = line[line.length - 1];
  return last ? last.x + textWidth(last.text, last.font, size) : 0;
};
