// NestGen "Field badges": six die-cut stickers, text outlined. Every line traces to nestgen.org.
// Usage: node make_stickers.js <fontsource-dir> <nestgen-mark.svg> <out-dir>
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const [fsDir, markPath, outDir] = process.argv.slice(2);
const load = f => { const b = fs.readFileSync(path.join(fsDir, f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const SANS = load('geist-sans/files/geist-sans-latin-800-normal.woff');
const MONO = load('geist-mono/files/geist-mono-latin-500-normal.woff');

// NestGen palette (nestgen.org CSS): brand orange / violet / blue, ink, paper.
const N = { orange: '#F3950D', violet: '#A21CF0', blue: '#1E45EC', ink: '#141414', paper: '#FFFFFF' };

function text(font, str, size, x, y, fill, anchor = 'middle', tracking = 0) {
  const sc = size / font.unitsPerEm, g = [...str].map(c => font.charToGlyph(c));
  const adv = g.map(q => q.advanceWidth * sc + tracking), w = adv.reduce((a, b) => a + b, 0) - tracking;
  const f = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
  let cx = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, svg = '';
  g.forEach((q, i) => {
    const d = q.getPath(0, 0, size).commands.map(c => c.type === 'Z' ? 'Z'
      : c.type + [c.x1, c.y1, c.x2, c.y2, c.x, c.y].filter(v => v !== undefined).map(f).join(' ')).join('');
    if (d.includes('NaN')) throw new Error('NaN glyph in ' + str);
    if (d) svg += `<path transform="translate(${f(cx)} ${f(y)})" d="${d}" fill="${fill}"/>`;
    cx += adv[i];
  });
  return { svg, width: w };
}

// ---- icons, drawn in a 300x200 box centred at (0,0); s = stroke colour, a = accent
const ICON = {
  drone: (s, a) => `<g fill="none" stroke="${s}" stroke-width="12" stroke-linecap="round">
      <line x1="-62" y1="-42" x2="62" y2="42"/><line x1="62" y1="-42" x2="-62" y2="42"/>
      <circle cx="-74" cy="-50" r="34" stroke="${a}"/><circle cx="74" cy="-50" r="34" stroke="${a}"/>
      <circle cx="-74" cy="50" r="34" stroke="${a}"/><circle cx="74" cy="50" r="34" stroke="${a}"/>
      <rect x="-24" y="-24" width="48" height="48" fill="${s}"/></g>`,
  dock: (s, a) => `<g fill="none" stroke="${s}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">
      <polygon points="-120,0 0,60 0,110 -120,50"/><polygon points="0,60 120,0 120,50 0,110"/>
      <polygon points="-120,0 0,-60 120,0 0,60"/>
      <ellipse cx="0" cy="0" rx="58" ry="29" stroke="${a}"/>
      <line x1="-16" y1="-10" x2="-16" y2="10" stroke="${a}"/><line x1="16" y1="-10" x2="16" y2="10" stroke="${a}"/><line x1="-16" y1="0" x2="16" y2="0" stroke="${a}"/>
      <line x1="0" y1="-80" x2="0" y2="-115" stroke-dasharray="2 16"/></g>`,
  talk: (s, a) => `<g fill="none" stroke-width="12" stroke-linejoin="round" stroke-linecap="round">
      <path d="M -130 -80 H 20 V 10 H -70 L -100 40 V 10 H -130 Z" stroke="${s}"/>
      <path d="M -20 -10 H 130 V 80 H 100 V 110 L 70 80 H -20 Z" stroke="${a}"/>
      <g fill="${a}" stroke="none"><circle cx="25" cy="35" r="9"/><circle cx="55" cy="35" r="9"/><circle cx="85" cy="35" r="9"/></g></g>`,
  robodog: (s, a) => `<g fill="none" stroke="${s}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round">
      <rect x="-110" y="-34" width="180" height="50" rx="14"/>
      <line x1="62" y1="-30" x2="92" y2="-56"/>
      <rect x="84" y="-92" width="70" height="44" rx="10"/>
      <circle cx="132" cy="-70" r="7" fill="${a}" stroke="${a}"/>
      <path d="M -90 16 L -104 60 L -88 100"/><path d="M -50 16 L -36 58 L -52 100"/>
      <path d="M 20 16 L 6 58 L 22 100"/><path d="M 54 16 L 70 60 L 54 100"/>
      <line x1="-70" y1="-34" x2="-70" y2="-62" stroke="${a}"/><circle cx="-70" cy="-74" r="11" stroke="${a}"/></g>`,
  formation: (s, a) => {
    const d = (x, y, c) => `<g transform="translate(${x} ${y}) scale(0.42)" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round">
      <line x1="-62" y1="-42" x2="62" y2="42"/><line x1="62" y1="-42" x2="-62" y2="42"/>
      <circle cx="-74" cy="-50" r="34"/><circle cx="74" cy="-50" r="34"/><circle cx="-74" cy="50" r="34"/><circle cx="74" cy="50" r="34"/></g>`;
    return d(0, -50, a) + d(-90, 45, s) + d(90, 45, s);
  },
};

const markB64 = fs.readFileSync(markPath).toString('base64');

// Badge: rounded square with a white die-cut border. Icon and headline share the same visual width (about 360 px).
const BADGES = [
  { key: 'nestgen', bg: N.ink, fg: N.paper, a: N.orange, lines: ['NESTGEN'], sub: 'SINCE 2022', icon: null },
  { key: 'bvlos', bg: N.blue, fg: N.paper, a: N.orange, lines: ['BVLOS', 'ATTENDEE'], sub: 'JOINED FROM 142 COUNTRIES', icon: 'drone' },
  { key: 'dock', bg: N.orange, fg: N.ink, a: N.paper, lines: ['DOCK', 'WHISPERER'], sub: 'READY FOR LAUNCH', icon: 'dock' },
  { key: 'talk', bg: N.violet, fg: N.paper, a: N.orange, lines: ['RAN OUT OF', 'TIME TALKING'], sub: 'EVERY SESSION, EVERY YEAR', icon: 'talk' },
  { key: 'physical', bg: N.ink, fg: N.paper, a: N.violet, lines: ['PHYSICAL AI', 'CREW'], sub: 'DOCKS, DRONES, DOGS', icon: 'robodog' },
  { key: 'alone', bg: N.paper, fg: N.ink, a: N.blue, lines: ['NOBODY', 'FLIES ALONE'], sub: 'NESTGEN COMMUNITY', icon: 'formation' },
];

function badge(b, ox = 0, oy = 0) {
  const S = 600, r = 64, cut = 16;
  let inner = `<rect x="${ox - cut}" y="${oy - cut}" width="${S + cut * 2}" height="${S + cut * 2}" rx="${r + cut}" fill="#FFFFFF"/>`;
  inner += `<rect x="${ox}" y="${oy}" width="${S}" height="${S}" rx="${r}" fill="${b.bg}" stroke="${b.bg === N.paper ? '#E4E4E4' : 'none'}" stroke-width="3"/>`;
  if (b.icon) inner += `<g transform="translate(${ox + 300} ${oy + 190}) scale(1.15)">${ICON[b.icon](b.fg, b.a)}</g>`;
  else inner += `<image x="${ox + 300 - 110}" y="${oy + 190 - 142}" width="220" height="284" href="data:image/svg+xml;base64,${markB64}"/>`;
  const size = b.lines.length === 1 ? 92 : 66;
  b.lines.forEach((l, i) => { inner += text(SANS, l, size, ox + 300, oy + (b.lines.length === 1 ? 450 : 410 + i * 70), b.fg, 'middle', 2).svg; });
  inner += text(MONO, b.sub, 22, ox + 300, oy + 548, b.bg === N.orange || b.bg === N.paper || b.bg === N.violet ? b.fg : b.a, 'middle', 3).svg;
  return inner;
}

fs.mkdirSync(outDir, { recursive: true });
const wrap = (w, h, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${title}</title>${body}</svg>`;
for (const b of BADGES) fs.writeFileSync(path.join(outDir, `sticker_${b.key}.svg`), wrap(632, 632, `NestGen sticker: ${b.lines.join(' ')}`, `<g transform="translate(16 16)">${badge(b)}</g>`));
// Sheet: 2 x 3, A5-ish proportion
let sheet = '';
BADGES.forEach((b, i) => { sheet += badge(b, 80 + (i % 2) * 700, 80 + Math.floor(i / 2) * 700); });
fs.writeFileSync(path.join(outDir, 'sticker_sheet.svg'), wrap(1460, 2160, 'NestGen field badges: sticker sheet', `<rect width="1460" height="2160" fill="#FFFFFF"/>${sheet}`));
console.log('Wrote', BADGES.length, 'stickers + sheet to', outDir);
