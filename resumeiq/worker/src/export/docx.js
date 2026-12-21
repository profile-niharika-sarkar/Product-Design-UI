import { strToU8, zipSync } from 'fflate';
import { PAGE_SIZES } from './pdf.js';

// Writes WordprocessingML directly: real Word styles, headings and list
// numbering, so the document is fully editable.
const FONT = { helvetica: 'Arial', times: 'Times New Roman' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tw = (pt) => Math.round(pt * 20);
const half = (pt) => Math.round(pt * 2);
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

const run = (text, props = '') => `<w:r>${props && `<w:rPr>${props}</w:rPr>`}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
const para = (style, content, props = '') => `<w:p><w:pPr><w:pStyle w:val="${style}"/>${props}</w:pPr>${content}</w:p>`;

function paragraph(b, t, right) {
  const muted = `<w:color w:val="${t.muted}"/>`;
  switch (b.type) {
    case 'name': return para('Title', run(b.text));
    case 'headline': return para('Subtitle', run(b.text));
    case 'contact': return para('Contact', run(b.text));
    case 'heading': return para('Heading1', run(b.text));
    case 'entry': return para('Heading2', run(b.title) + (b.right ? `<w:r><w:tab/></w:r>${run(b.right, `<w:b w:val="0"/>${muted}<w:sz w:val="${half(t.base)}"/>`)}` : ''),
      `<w:tabs><w:tab w:val="right" w:pos="${right}"/></w:tabs>`)
      + (b.subtitle ? para('Normal', run(b.subtitle, muted), '<w:keepNext/>') : '');
    case 'meta': return para('Normal', run(`${b.label}: `, '<w:b/>') + run(b.text));
    case 'bullet': return para('ListBullet', run(b.text));
    case 'bar': return para('Normal', `${run(b.text)}<w:r><w:tab/></w:r>${run(b.label, '<w:b/>')}`, `<w:tabs><w:tab w:val="right" w:pos="${right}"/></w:tabs>`);
    default: return para('Normal', run(b.text));
  }
}

function styles(t) {
  const style = (id, name, ppr, rpr, extra = '') =>
    `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'}${extra}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const jc = `<w:jc w:val="${t.nameAlign}"/>`;
  const rule = t.headingRule ? `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="${t.accent}"/></w:pBdr>` : '';
  const rich = (size, color, bold) => `${bold ? '<w:b/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${half(size)}"/><w:szCs w:val="${half(size)}"/>`;
  return `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${FONT[t.font]}" w:hAnsi="${FONT[t.font]}" w:eastAsia="${FONT[t.font]}" w:cs="${FONT[t.font]}"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault></w:docDefaults>${
    style('Normal', 'Normal', `<w:spacing w:before="0" w:after="40" w:line="${Math.round(240 * t.lineHeight * 0.87)}" w:lineRule="auto"/>`, rich(t.base, t.text))
  }${style('Title', 'Title', `<w:spacing w:after="40" w:line="240" w:lineRule="auto"/>${jc}`, rich(t.nameSize, t.nameColor, true))
  }${style('Subtitle', 'Subtitle', jc, rich(t.base + 1.5, t.muted))
  }${style('Contact', 'Contact', jc, rich(t.base - 0.5, t.muted))
  }${style('Heading1', 'heading 1', `<w:keepNext/><w:keepLines/>${rule}<w:spacing w:before="${tw(t.sectionGap)}" w:after="80"/><w:outlineLvl w:val="0"/>`, rich(t.headingSize, t.accent, true))
  }${style('Heading2', 'heading 2', '<w:keepNext/><w:keepLines/><w:spacing w:before="100" w:after="20"/><w:outlineLvl w:val="1"/>', rich(t.base + 0.5, t.text, true))
  }${style('ListBullet', 'List Bullet', '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>', '')
  }</w:styles>`;
}

/** Renders { template, blocks } to DOCX bytes. */
export function renderDocx({ template: t, blocks }, { title = 'Resume', author = '', pageSize = 'a4', now = new Date() } = {}) {
  const [w, h] = PAGE_SIZES[pageSize] ?? PAGE_SIZES.a4;
  const right = tw(w - 2 * t.margin);
  const m = tw(t.margin);
  const body = blocks.map((b) => paragraph(b, t, right)).join('') || para('Normal', '');
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  const iso = now.toISOString().replace(/\.\d+Z/, 'Z');
  const files = {
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${ct}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${ct}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${ct}.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    '_rels/.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${rel}/numbering" Target="numbering.xml"/></Relationships>`,
    'word/document.xml': `${HEAD}<w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w="${tw(w)}" w:h="${tw(h)}"/><w:pgMar w:top="${m}" w:right="${m}" w:bottom="${m}" w:left="${m}" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    'word/styles.xml': styles(t),
    'word/numbering.xml': `${HEAD}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:pStyle w:val="ListBullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="280" w:hanging="240"/></w:pPr><w:rPr><w:color w:val="${t.accent}"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`,
    'docProps/core.xml': `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dc:creator>${esc(author)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created></cp:coreProperties>`,
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), { level: 1 });
}
