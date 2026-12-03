// Generates the coaster artwork as standalone SVGs with all text converted to outlines.
// Usage: node make_coaster.js <dir-with-woff-files> <out-dir>
// Needs opentype.js (npm i opentype.js) and the @fontsource Geist Mono .woff file.
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const [fontDir, outDir] = process.argv.slice(2);
const buf = fs.readFileSync(path.join(fontDir, 'geist-mono-latin-600-normal.woff'));
const mono = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

// Eucalyptus route: e900 base, e200 accent, e50 line (FlytBase Eucalyptus / Success scale)
const C = { charcoal: '#0F2219', orange: '#72A899', white: '#EAF0EE' };
const CX = 600, CY = 600, TRIM = 564, BLEED = 600;

// Text on a circle, centred on angle `at` (degrees, 0 = top), reading clockwise (outside) or anticlockwise (bottom, upright).
function arcText(str, size, r, at, tracking, fill, bottom = false) {
  const glyphs = mono.stringToGlyphs(str);
  const scale = size / mono.unitsPerEm;
  const adv = glyphs.map(g => g.advanceWidth * scale + tracking);
  const total = adv.reduce((a, b) => a + b, 0) - tracking;
  let x = -total / 2, out = '';
  glyphs.forEach((g, i) => {
    const mid = x + (adv[i] - tracking) / 2;
    const a = (at * Math.PI / 180) + (bottom ? -1 : 1) * mid / r;
    const px = CX + r * Math.sin(a), py = CY - r * Math.cos(a);
    const rot = bottom ? (a * 180 / Math.PI + 180) : (a * 180 / Math.PI);
    // Draw at the origin and centre via transform: opentype.js emits NaN for coordinates that round to -0.
    const d = g.getPath(0, 0, size).toPathData(2);
    const half = ((adv[i] - tracking) / 2).toFixed(2);
    if (d && !d.includes('NaN')) out += `<path transform="translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${rot.toFixed(3)}) translate(-${half} 0)" d="${d}" fill="${fill}"/>`;
    x += adv[i];
  });
  return out;
}

function ticks(color, accent) {
  let s = '';
  for (let i = 0; i < 18; i++) {           // 18 ticks = every 5 s around a 90 s dial
    const a = i * 20 * Math.PI / 180, major = i === 0 || i === 9; // long ticks = 00:00 (top) and 00:45 (bottom); full turn = 01:30
    const r1 = major ? 452 : 474, r2 = 506;
    s += `<line x1="${(CX + r1 * Math.sin(a)).toFixed(1)}" y1="${(CY - r1 * Math.cos(a)).toFixed(1)}" x2="${(CX + r2 * Math.sin(a)).toFixed(1)}" y2="${(CY - r2 * Math.cos(a)).toFixed(1)}" stroke="${color}" stroke-width="${major ? 10 : 6}" stroke-linecap="butt"/>`;
  }
  return s;
}

// The trace motif: dock (bottom-left) -> alarm (top-right on the fence), dotted, inside a site fence.
const copyTop = 'DRONE UDD GAYA. CHAI ABHI GARAM HAI';

// Minimal v2: one trace from dock to alarm, a short fence line, the drone arriving. Nothing else.
function plan(line, accent, onePrint) {
  return `
  <line x1="700" y1="300" x2="900" y2="500" stroke="${line}" stroke-width="6"/>
  <path d="M 430 790 C 420 600, 540 480, 700 456" fill="none" stroke="${accent}" stroke-width="20" stroke-linecap="round" stroke-dasharray="0 40"/>
  <rect x="398" y="790" width="64" height="64" fill="${accent}"/>
  <rect x="418" y="810" width="24" height="24" fill="${onePrint ? 'none' : C.charcoal}"/>
  <circle cx="800" cy="400" r="44" fill="none" stroke="${line}" stroke-width="8"/>
  <circle cx="800" cy="400" r="12" fill="${line}"/>
  <g transform="translate(704 462) rotate(14) scale(0.8)" stroke="${line}" stroke-width="8" fill="none">
    <line x1="-26" y1="-26" x2="26" y2="26"/><line x1="26" y1="-26" x2="-26" y2="26"/>
    <circle cx="-30" cy="-30" r="16"/><circle cx="30" cy="-30" r="16"/><circle cx="-30" cy="30" r="16"/><circle cx="30" cy="30" r="16"/>
  </g>`;
}

function front({ bg, line, accent, onePrint }) {
  const disc = bg ? `<circle cx="${CX}" cy="${CY}" r="${BLEED}" fill="${bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" width="1200" height="1200">
  <title>FlytBase coaster (India): Drone udd gaya. Chai abhi garam hai</title>
  <!-- 1200 px = 101.6 mm at 300 dpi. Trim circle r=${TRIM}, bleed r=${BLEED}, safe area r=504. -->
  ${disc}
  <circle cx="${CX}" cy="${CY}" r="530" fill="none" stroke="${line}" stroke-width="6"/>
  ${arcText(copyTop, 38, 450, 0, 6, line)}
  ${arcText('90 SECONDS', 30, 470, 180, 10, line, true)}
  ${plan(line, onePrint ? line : accent, onePrint)}
</svg>`;
}

fs.mkdirSync(outDir, { recursive: true });
// 1) Print-ready 3-colour artwork, transparent background (charcoal is printed as the base disc).
fs.writeFileSync(path.join(outDir, 'coaster_front_3color.svg'), front({ bg: C.charcoal, line: C.white, accent: C.orange }));
// 2) Artwork only, transparent background, for placing on any substrate.
fs.writeFileSync(path.join(outDir, 'coaster_front_transparent.svg'), front({ bg: null, line: C.white, accent: C.orange }));
// 3) One-colour print (charcoal ink on natural cork / kraft board).
fs.writeFileSync(path.join(outDir, 'coaster_front_1color.svg'), front({ bg: null, line: C.charcoal, accent: C.charcoal, onePrint: true }));
console.log('Wrote coaster SVGs to', outDir);
