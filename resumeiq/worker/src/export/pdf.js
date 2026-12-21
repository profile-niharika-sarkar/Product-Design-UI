import { lineWidth, textWidth, toWinAnsi, wrap } from './text.js';

// A small PDF writer. General-purpose libraries need 50-100 ms of CPU on a cold
// start, and Workers Free allows 10 ms per request. Text is written with the
// standard fonts and WinAnsi encoding, so it is selectable and easy to parse.

export const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] };
const FONTS = {
  helvetica: { regular: 'helvetica', bold: 'helveticaBold' },
  times: { regular: 'times', bold: 'timesBold' },
};
const BASE_FONTS = { helvetica: 'Helvetica', helveticaBold: 'Helvetica-Bold', times: 'Times-Roman', timesBold: 'Times-Bold' };

const n = (v) => String(Math.round(v * 100) / 100);
const rgb = (hex) => [0, 2, 4].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');
const escape = (s) => s.replace(/[\\()]/g, '\\$&');
const utf16 = (s) => `<FEFF${[...Array(s.length).keys()].map((i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`;

/** Measures a block into rows that can be placed on a page. */
function measure(block, t, width) {
  const f = FONTS[t.font];
  const run = (text, font = f.regular) => ({ text: toWinAnsi(text), font });
  const rows = (runs, { size = t.base, color = t.text, indent = 0, align = 'left', w = width - indent, lead = t.lineHeight } = {}) =>
    wrap(runs, size, w).map((line) => ({
      line, size, color, height: size * lead,
      x: align === 'center' ? (width - lineWidth(line, size)) / 2 : indent,
    }));

  switch (block.type) {
    case 'name': return { rows: rows([run(block.text, f.bold)], { size: t.nameSize, color: t.nameColor, align: t.nameAlign, lead: 1.2 }), before: 0 };
    case 'headline': return { rows: rows([run(block.text)], { size: t.base + 1.5, color: t.muted, align: t.nameAlign }), before: 2 };
    case 'contact': return { rows: rows([run(block.text)], { size: t.base - 0.5, color: t.muted, align: t.nameAlign }), before: 2 };
    case 'heading': return { rows: rows([run(block.text, f.bold)], { size: t.headingSize, color: t.accent, lead: 1.35 }), before: t.sectionGap, after: t.headingRule ? 5 : 2, rule: t.headingRule, keep: true };
    case 'entry': {
      const right = block.right ? toWinAnsi(block.right) : '';
      const rw = right ? textWidth(right, f.regular, t.base) + 12 : 0;
      const title = rows([run(block.title, f.bold)], { size: t.base + 0.5, w: width - rw });
      if (right && title.length) title[0].right = { text: right, size: t.base, x: width - rw + 12, font: f.regular, color: t.muted };
      const sub = block.subtitle ? rows([run(block.subtitle)], { color: t.muted }) : [];
      return { rows: [...title, ...sub], before: 5, keep: true };
    }
    case 'meta': return { rows: rows([run(`${block.label}: `, f.bold), run(block.text)]), before: 1.5 };
    case 'bullet': {
      const r = rows([run(block.text)], { indent: 12 });
      if (r.length) r[0].bullet = true;
      return { rows: r, before: 1.5 };
    }
    case 'bar': {
      const r = rows([run(block.text)], { w: width * 0.42 });
      if (r.length) r[0].bar = { value: block.value, label: toWinAnsi(block.label) };
      return { rows: r, before: 4 };
    }
    default: return { rows: rows([run(block.text)]), before: 1.5 };
  }
}

/** Renders { template, blocks } to PDF bytes. */
export function renderPdf({ template: t, blocks }, { title = 'Resume', author = '', pageSize = 'a4', now = new Date() } = {}) {
  const [W, H] = PAGE_SIZES[pageSize] ?? PAGE_SIZES.a4;
  const width = W - 2 * t.margin;
  const f = FONTS[t.font];
  const fontIds = { [f.regular]: 'F1', [f.bold]: 'F2' };
  const pages = [[]];
  let y = H - t.margin;
  const bottom = t.margin;
  const out = (s) => pages[pages.length - 1].push(s);
  const newPage = () => { pages.push([]); y = H - t.margin; };
  const text = (s, font, size, color, x, base) =>
    out(`BT /${fontIds[font]} ${n(size)} Tf ${rgb(color)} rg ${n(x)} ${n(base)} Td (${escape(s)}) Tj ET`);

  const items = blocks.map((b) => measure(b, t, width)).filter((b) => b.rows.length);
  const sum = (rows) => rows.reduce((s, r) => s + r.height, 0);
  items.forEach((item, i) => {
    // Keep headings with what follows, and avoid leaving a single line behind.
    let need = item.before + (item.keep ? sum(item.rows) + (item.after ?? 0) : sum(item.rows.slice(0, 2)));
    for (let j = i; items[j]?.keep && items[j + 1]; j += 1) {
      const next = items[j + 1];
      need += next.before + (next.keep ? sum(next.rows) + (next.after ?? 0) : sum(next.rows.slice(0, 2)));
    }
    const atTop = y === H - t.margin;
    if (!atTop && y - need < bottom) newPage();
    if (y !== H - t.margin) y -= item.before;
    item.rows.forEach((row, k) => {
      const left = item.rows.length - k;
      const orphan = left === 2 && k > 0 && y - row.height - item.rows[k + 1].height < bottom;
      if (y - row.height < bottom || orphan) newPage();
      const base = y - row.height + row.size * 0.32;
      if (row.bullet) text('\u0095', f.regular, row.size, t.accent, t.margin + 2, base);
      for (const r of row.line) text(r.text, r.font, row.size, row.color, t.margin + row.x + r.x, base);
      if (row.right) text(row.right.text, row.right.font, row.right.size, row.right.color, t.margin + row.right.x, base);
      if (row.bar) {
        const x = t.margin + width * 0.45;
        const w = width * 0.43;
        out(`${rgb('E2E8F0')} rg ${n(x)} ${n(base)} ${n(w)} 6 re f`);
        if (row.bar.value > 0) out(`${rgb('519872')} rg ${n(x)} ${n(base)} ${n((w * row.bar.value) / 100)} 6 re f`);
        text(row.bar.label, f.bold, t.base, t.text, x + w + 8, base);
      }
      y -= row.height;
    });
    if (item.rule) out(`${rgb(t.accent)} RG 0.6 w ${n(t.margin)} ${n(y)} m ${n(W - t.margin)} ${n(y)} l S`);
    y -= item.after ?? 0;
  });

  // Objects: 1 catalog, 2 page tree, 3-4 fonts, 5 info, then page/content pairs.
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (en) /ViewerPreferences << /DisplayDocTitle true >> >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
    ...[f.regular, f.bold].map((k) => `<< /Type /Font /Subtype /Type1 /BaseFont /${BASE_FONTS[k]} /Encoding /WinAnsiEncoding >>`),
    `<< /Title ${utf16(title)} /Author ${utf16(author)} /Creator (ResumeIQ) /Producer (ResumeIQ) /CreationDate (D:${now.toISOString().replace(/\D/g, '').slice(0, 14)}Z) >>`,
  ];
  pages.forEach((content, i) => {
    const stream = content.join('\n');
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    );
  });

  let pdf = '%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n';
  const offsets = objects.map((o, i) => { const at = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  // Every character is one byte by construction, so string offsets are file offsets.
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) bytes[i] = pdf.charCodeAt(i);
  return bytes;
}
