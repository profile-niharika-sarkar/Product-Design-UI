// "Count to 90": 90 ticks, one per second. Tick 0 = alarm (status red); ticks brighten through the
// FlytBase Eucalyptus scale as time passes. Writes the dial for screens and the tote print (text outlined).
// Usage: node make_dial.js <fontsource-dir> <out-dir>
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const [fsDir, outDir] = process.argv.slice(2);
const load = f => { const b = fs.readFileSync(path.join(fsDir, f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const LORA = load('lora/files/lora-latin-400-normal.woff');
const LORA_I = load('lora/files/lora-latin-400-italic.woff');
const MONO = load('geist-mono/files/geist-mono-latin-500-normal.woff');

const E = { e50: '#EAF0EE', e100: '#BACDD0', e200: '#72A899', e400: '#3A7A65', e600: '#2B5A4A', e800: '#1B3A30', e900: '#0F2219' };
const ALARM = '#F43F5E';

function text(font, str, size, x, y, fill, anchor = 'start', tracking = 0) {
  const sc = size / font.unitsPerEm, g = [...str].map(c => font.charToGlyph(c));
  const adv = g.map(q => q.advanceWidth * sc + tracking), w = adv.reduce((a, b) => a + b, 0) - tracking;
  let cx = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, svg = '';
  // Build path data from the glyph commands directly: opentype.js toPathData() can emit NaN when rounding near -0.
  const f = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
  g.forEach((q, i) => {
    const d = q.getPath(0, 0, size).commands.map(c => c.type === 'Z' ? 'Z'
      : c.type + [c.x1, c.y1, c.x2, c.y2, c.x, c.y].filter(v => v !== undefined).map(f).join(' ')).join('');
    if (d.includes('NaN')) throw new Error('NaN glyph in ' + str);
    if (d) svg += `<path transform="translate(${f(cx)} ${f(y)})" d="${d}" fill="${fill}"/>`; cx += adv[i]; });
  return { svg, width: w };
}
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');

// cx, cy, r: centre and outer radius; len: tick length; mono: single colour for one-colour print
function ticks(cx, cy, r, len, w, mono) {
  let s = '';
  for (let i = 0; i < 90; i++) {
    const a = i * 4 * Math.PI / 180, major = i % 15 === 0;
    const r1 = r - (major ? len * 1.6 : len);
    const t = i / 89;
    const col = mono || (i === 0 ? ALARM : t < 1 / 3 ? E.e400 : t < 2 / 3 ? E.e200 : E.e50);   // 3 stepped tones = 30 s each, print-friendly
    s += `<line x1="${(cx + r1 * Math.sin(a)).toFixed(1)}" y1="${(cy - r1 * Math.cos(a)).toFixed(1)}" x2="${(cx + r * Math.sin(a)).toFixed(1)}" y2="${(cy - r * Math.cos(a)).toFixed(1)}" stroke="${col}" stroke-width="${i === 0 ? w * 1.6 : w}"/>`;
  }
  return s;
}

fs.mkdirSync(outDir, { recursive: true });
// 1) screen dial: ticks only (numerals are live HTML type on the hero / post)
fs.writeFileSync(path.join(outDir, 'dial_ticks.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><title>Count to 90: dial</title>${ticks(500, 500, 480, 56, 7)}</svg>`);

// 2) tote print, 12 x 14 in artboard (1200 x 1400), transparent, prints on an e800 tote
function tote(mono) {
  const ink = mono ? E.e50 : null;
  const ninety = text(LORA, '90', 330, 600, 640, E.e50, 'middle');
  const sec = text(MONO, 'SECONDS', 34, 600, 720, mono ? E.e50 : E.e100, 'middle', 10);
  const l1 = text(LORA, 'Alarm at 0.', 92, 600, 1110, E.e50, 'middle');
  const a = text(LORA, 'Airborne by ', 92, 0, 0, E.e50).width, b = text(LORA_I, '90', 92, 0, 0, E.e50).width, x0 = 600 - (a + b) / 2;
  const l2a = text(LORA, 'Airborne by ', 92, x0, 1220, E.e50), l2b = text(LORA_I, '90', 92, x0 + a, 1220, mono ? E.e50 : E.e200);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1400" width="1200" height="1400">
  <title>FlytBase tote: Alarm at 0. Airborne by 90</title>
  <!-- 1200x1400 artboard = 12 x 14 in print area. Transparent; prints on a eucalyptus e800 tote. Text outlined. -->
  ${ticks(600, 520, 420, 52, 9, ink)}${ninety.svg}${sec.svg}${l1.svg}${l2a.svg}${l2b.svg}
</svg>`;
}
fs.writeFileSync(path.join(outDir, 'tote_print.svg'), tote(false));
fs.writeFileSync(path.join(outDir, 'tote_print_1color.svg'), tote(true));
console.log('Wrote dial and tote prints to', outDir);
