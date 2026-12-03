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

// The product, drawn plainly: an autonomous drone dock (drone-in-a-box) with its lids open and the drone lifting off.
// Local coordinates centred on the dial; s = scale. faceL / faceR: side shading (null = outline only, e.g. on fabric).
function dockDrone(cx, cy, s, { line, accent, faceL, faceR, lift }) {
  const P = pts => pts.map(([x, y]) => `${x},${y}`).join(' ');
  const rotor = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="50" ry="14" fill="none" stroke="${accent}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="6" fill="${line}"/>`;
  return `<g transform="translate(${cx} ${cy}) scale(${s})" stroke-linejoin="round" stroke-linecap="round">
    <!-- lift path -->
    <line x1="0" y1="-128" x2="0" y2="118" stroke="${lift}" stroke-width="6" stroke-dasharray="2 18"/>
    <!-- dock body: low, wide station -->
    <polygon points="${P([[-180, 150], [0, 240], [0, 312], [-180, 222]])}" fill="${faceL || 'none'}" stroke="${line}" stroke-width="7"/>
    <polygon points="${P([[0, 240], [180, 150], [180, 222], [0, 312]])}" fill="${faceR || 'none'}" stroke="${line}" stroke-width="7"/>
    <g stroke="${line}" stroke-width="5"><line x1="40" y1="246" x2="40" y2="276"/><line x1="70" y1="231" x2="70" y2="261"/><line x1="100" y1="216" x2="100" y2="246"/></g>
    <!-- lids slid open to the sides -->
    <polygon points="${P([[-180, 150], [-90, 105], [-205, 48], [-295, 93]])}" fill="${faceL || 'none'}" stroke="${line}" stroke-width="7"/>
    <polygon points="${P([[180, 150], [90, 105], [205, 48], [295, 93]])}" fill="${faceR || 'none'}" stroke="${line}" stroke-width="7"/>
    <!-- open top + landing pad with H -->
    <polygon points="${P([[-180, 150], [0, 60], [180, 150], [0, 240]])}" fill="none" stroke="${line}" stroke-width="7"/>
    <ellipse cx="0" cy="150" rx="92" ry="46" fill="none" stroke="${accent}" stroke-width="6"/>
    <g stroke="${accent}" stroke-width="8"><line x1="-26" y1="133" x2="-26" y2="167"/><line x1="26" y1="133" x2="26" y2="167"/><line x1="-26" y1="150" x2="26" y2="150"/></g>
    <!-- antenna / weather mast -->
    <g stroke="${line}" stroke-width="6"><line x1="150" y1="165" x2="150" y2="10"/><line x1="128" y1="34" x2="172" y2="34"/></g>
    <circle cx="150" cy="6" r="9" fill="${line}"/>
    <!-- drone -->
    <g stroke="${line}" stroke-width="7" fill="none">
      <line x1="0" y1="-196" x2="-112" y2="-168"/><line x1="0" y1="-196" x2="112" y2="-168"/>
      <line x1="0" y1="-196" x2="-74" y2="-228"/><line x1="0" y1="-196" x2="74" y2="-228"/>
    </g>
    ${rotor(-74, -232)}${rotor(74, -232)}${rotor(-112, -172)}${rotor(112, -172)}
    <ellipse cx="0" cy="-196" rx="44" ry="22" fill="${faceR || 'none'}" stroke="${line}" stroke-width="7"/>
    <circle cx="0" cy="-160" r="12" fill="${line}"/>
  </g>`;
}

fs.mkdirSync(outDir, { recursive: true });
// 1) screen dial: ticks only (numerals are live HTML type on the hero / post)
fs.writeFileSync(path.join(outDir, 'dial_product.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><title>Count to 90: drone dock</title>${ticks(500, 500, 480, 56, 7)}${dockDrone(500, 470, 1.05, { line: E.e50, accent: E.e200, faceL: E.e800, faceR: E.e600, lift: E.e200 })}${text(MONO, '90 SECONDS', 26, 500, 880, E.e100, 'middle', 8).svg}</svg>`);
fs.writeFileSync(path.join(outDir, 'dial_ticks.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><title>Count to 90: dial</title>${ticks(500, 500, 480, 56, 7)}</svg>`);

// 2) tote print, 12 x 14 in artboard (1200 x 1400), transparent, prints on an e800 tote
function tote(mono) {
  const ink = mono ? E.e50 : null;
  const product = dockDrone(600, 500, 0.95, { line: E.e50, accent: mono ? E.e50 : E.e200, faceL: null, faceR: mono ? null : E.e400, lift: mono ? E.e50 : E.e200 });
  const sec = text(MONO, '90 SECONDS', 28, 600, 840, mono ? E.e50 : E.e100, 'middle', 10);
  const tag = text(MONO, 'AUTONOMOUS DRONE SECURITY', 30, 600, 1300, mono ? E.e50 : E.e100, 'middle', 8);
  const l1 = text(LORA, 'Alarm at 0.', 92, 600, 1090, E.e50, 'middle');
  const a = text(LORA, 'Airborne by ', 92, 0, 0, E.e50).width, b = text(LORA_I, '90', 92, 0, 0, E.e50).width, x0 = 600 - (a + b) / 2;
  const l2a = text(LORA, 'Airborne by ', 92, x0, 1200, E.e50), l2b = text(LORA_I, '90', 92, x0 + a, 1200, mono ? E.e50 : E.e200);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1400" width="1200" height="1400">
  <title>FlytBase tote: Alarm at 0. Airborne by 90</title>
  <!-- 1200x1400 artboard = 12 x 14 in print area. Transparent; prints on a eucalyptus e800 tote. Text outlined. -->
  ${ticks(600, 520, 420, 52, 9, ink)}${product}${sec.svg}${l1.svg}${l2a.svg}${l2b.svg}${tag.svg}
</svg>`;
}
fs.writeFileSync(path.join(outDir, 'tote_print.svg'), tote(false));
fs.writeFileSync(path.join(outDir, 'tote_print_1color.svg'), tote(true));
console.log('Wrote dial and tote prints to', outDir);
