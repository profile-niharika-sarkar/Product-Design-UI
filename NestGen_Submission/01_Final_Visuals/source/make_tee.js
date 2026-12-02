// NestGen "Return to nest" tee: generates print-ready SVGs with all text outlined.
// Usage: node make_tee.js <fontsource-dir> <logo-svg> <out-dir>
// Needs opentype.js and @fontsource/{geist-mono,geist-sans,instrument-serif} (.woff files).
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const [fsDir, logoPath, outDir] = process.argv.slice(2);
const load = f => { const b = fs.readFileSync(path.join(fsDir, f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const MONO = load('geist-mono/files/geist-mono-latin-500-normal.woff');
const SERIF = load('instrument-serif/files/instrument-serif-latin-400-normal.woff');
const SERIF_I = load('instrument-serif/files/instrument-serif-latin-400-italic.woff');

// Print palette on a black tee: the three faces of the NestGen mark + white.
// Blue uses the mark's light stop (#1E83EC): #1E45EC is too dark to read on black cotton.
const C = { white: '#FFFFFF', orange: '#F3950D', violet: '#A21CF0', blue: '#1E83EC' };

// Outline a string. anchor: 'start' | 'middle' | 'end'. Returns { svg, width }.
function text(font, str, size, x, y, fill, anchor = 'start', tracking = 0) {
  const scale = size / font.unitsPerEm;
  const glyphs = [...str].map(ch => font.charToGlyph(ch));   // 1:1 mapping, no shaping needed for Latin caps/lowercase
  const adv = glyphs.map(g => g.advanceWidth * scale + tracking);
  const width = adv.reduce((a, b) => a + b, 0) - tracking;
  let cx = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  let svg = '';
  glyphs.forEach((g, i) => {
    // Draw at a small offset and undo it in the transform: opentype.js emits NaN for coordinates that round to -0.
    const d = g.getPath(0.37, 0.37, size).toPathData(2);
    if (d.includes('NaN')) throw new Error(`NaN outline for "${str[i]}" in "${str}"`);
    if (d) svg += `<path transform="translate(${(cx - 0.37).toFixed(2)} ${(y - 0.37).toFixed(2)})" d="${d}" fill="${fill}"/>`;
    cx += adv[i];
  });
  return { svg, width };
}

const logoB64 = Buffer.from(fs.readFileSync(logoPath)).toString('base64');
const logo = (x, y, w) => { const h = w * 221 / 171; return `<image x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w}" height="${h.toFixed(1)}" href="data:image/svg+xml;base64,${logoB64}"/>`; };

// ---- The 12 landings (nestgen.org "Through the years"), outermost = first
const EVENTS = [
  ['’22 SUMMIT', 'BVLOS'], ['’23 SUMMIT', 'BVLOS'], ['’23 XPRESS', 'BVLOS'], ['’23 SOCIAL', 'LAS VEGAS'],
  ['’24 SUMMIT', 'BVLOS'], ['’24 XPRESS', 'SHOW FLOOR'], ['’25 SUMMIT', 'BVLOS'], ['’25 FORUM', 'HOUSTON'],
  ['’26 RETREAT', 'JAIPUR'], ['’26 NGX', 'SINT-TRUIDEN'], ['’26 FORUM', 'DETROIT'], ['’26 SUMMIT', 'BVLOS'],
];
const groupColor = i => (i < 4 ? C.orange : i < 8 ? C.violet : C.blue);

function backPrint() {
  const CX = 600, CY = 700, SX = 0.86, SY = 1.08;          // slightly tall ellipse to use the print height
  const A0 = -70, STEP = 32, R0 = 430, DR = 26;           // clockwise from 12 o'clock: one turn inward, arms never share an angle
  const pos = t => { const a = (A0 + t * STEP) * Math.PI / 180, r = R0 - t * DR; return [CX + SX * r * Math.sin(a), CY - SY * r * Math.cos(a), a, r]; };

  let out = '';
  // flight path, one colour group per 4 landings
  for (let g = 0; g < 3; g++) {
    const pts = [];
    for (let t = g * 4; t <= Math.min(g * 4 + 4, 11); t += 0.05) pts.push(pos(t));
    out += `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${groupColor(g * 4)}" stroke-width="${[13, 10, 8][g]}" stroke-linecap="round" stroke-dasharray="0 ${[28, 22, 17][g]}"/>`;
  }
  // final approach: last landing -> top face of the nest mark
  const [lx, ly] = pos(11);
  out += `<path d="M ${lx.toFixed(1)} ${ly.toFixed(1)} Q ${CX - 60} ${CY - 120} ${CX - 6} ${CY - 34}" fill="none" stroke="${C.blue}" stroke-width="8" stroke-linecap="round" stroke-dasharray="0 17"/>`;

  // landings + labels
  EVENTS.forEach(([l1, l2], i) => {
    const [x, y, a, r] = pos(i);
    const col = groupColor(i), labelCol = i >= 4 && i < 8 ? '#B84DF5' : col;   // #A21CF0 drops out on black at small sizes
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#000" stroke="${col}" stroke-width="7"/>`;
    // outer arm labels go inward, inner arm labels go outward
    const lr = r + 40;                                      // every label sits just outside its landing
    const tx = CX + SX * lr * Math.sin(a), ty = CY - SY * lr * Math.cos(a) + (Math.cos(a) < -0.3 ? 30 : Math.cos(a) > 0.3 ? -24 : 8);
    const s = Math.sin(a);
    const anchor = Math.abs(s) < 0.3 ? 'middle' : (s > 0 ? 'start' : 'end');
    out += text(MONO, l1, 28, tx, ty, labelCol, anchor, 1.5).svg;
    out += text(MONO, l2, 22, tx, ty + 28, C.white, anchor, 1.5).svg;
  });

  out += logo(CX, CY, 150);

  // headline + header
  const head = text(MONO, 'RTH  ·  BATT 08%  ·  12 LANDINGS  ·  2022-2026', 30, 624, 104, C.white, 'middle', 2);
  const batt = `<g transform="translate(${(624 - head.width / 2 - 74).toFixed(1)} 78)"><rect x="0" y="0" width="50" height="26" fill="none" stroke="${C.white}" stroke-width="3"/><rect x="50" y="8" width="5" height="10" fill="${C.white}"/><rect x="5" y="5" width="6" height="16" fill="${C.orange}"/></g>`;
  const l1 = text(SERIF, 'Low battery.', 156, 600, 1372, C.white, 'middle');
  const a = text(SERIF, 'Returning to ', 156, 0, 0, C.white).width, b = text(SERIF_I, 'nest', 156, 0, 0, C.white).width;
  const x0 = 600 - (a + b) / 2;
  const l2a = text(SERIF, 'Returning to ', 156, x0, 1520, C.white);
  const l2b = text(SERIF_I, 'nest', 156, x0 + a, 1520, C.orange);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1200 1600" width="1200" height="1600">
  <title>NestGen tee back: Low battery. Returning to nest</title>
  <!-- 1200x1600 px artboard = 12 x 16 in print area at 100 ppi (scale to 3600x4800 for 300 dpi). Transparent: prints on a black tee. -->
  ${batt}${head.svg}${out}${l1.svg}${l2a.svg}${l2b.svg}
</svg>`;
}

function frontPrint() {
  const t1 = text(MONO, 'RETURN TO NEST', 44, 300, 470, C.white, 'middle', 4);
  const t2 = text(MONO, 'SINCE 2022', 30, 300, 524, C.orange, 'middle', 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 600 600" width="600" height="600">
  <title>NestGen tee front: left chest</title>
  <!-- 600x600 px = 4 x 4 in left-chest print at 150 ppi. Official NestGen mark (nestgen.org favicon.svg), unmodified. -->
  ${logo(300, 220, 220)}${t1.svg}${t2.svg}
</svg>`;
}

function sleevePrint() {
  const t = text(MONO, 'RAN OUT OF TIME TALKING', 36, 400, 60, C.white, 'middle', 3);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 90" width="800" height="90"><title>NestGen tee sleeve</title>${t.svg}</svg>`;
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'tee_back_print.svg'), backPrint());
fs.writeFileSync(path.join(outDir, 'tee_front_chest_print.svg'), frontPrint());
fs.writeFileSync(path.join(outDir, 'tee_sleeve_print.svg'), sleevePrint());
console.log('Wrote tee prints to', outDir);
