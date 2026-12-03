// "Drone Shift" crew tee for security service providers. Generates print SVGs with all text outlined.
// Usage: node make_crew_tee.js <fontsource-dir> <flytbase-white-logo.svg> <out-dir>
// Copy lines trace to flytbase.com/industries/security-service-providers:
//   "Automated missions execute 24/7"  ·  "Manual patrol logs to automated documentation"
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const [fsDir, logoPath, outDir] = process.argv.slice(2);
const load = f => { const b = fs.readFileSync(path.join(fsDir, f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const SANS = load('geist-sans/files/geist-sans-latin-800-normal.woff');
const MONO = load('geist-mono/files/geist-mono-latin-500-normal.woff');

// FlytBase core brand: off-white dh + Signal Orange o400, printed on a charcoal tee.
const C = { ink: '#F0F0F0', orange: '#D95B28' };

// Outline text from glyph commands (avoids opentype.js toPathData NaN near -0).
function text(font, str, size, x, y, fill, anchor = 'start', tracking = 0) {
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

// Drone lifting off its dock: the product, in line art (same drawing as the green route, brand colours here).
function dockDrone(cx, cy, s, line, accent) {
  const P = pts => pts.map(([x, y]) => `${x},${y}`).join(' ');
  const rotor = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="50" ry="14" fill="none" stroke="${accent}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="7" fill="${line}"/>`;
  return `<g transform="translate(${cx} ${cy}) scale(${s})" stroke-linejoin="round" stroke-linecap="round">
    <line x1="0" y1="-78" x2="0" y2="118" stroke="${accent}" stroke-width="8" stroke-dasharray="2 20"/>
    <polygon points="${P([[-180, 150], [0, 240], [0, 312], [-180, 222]])}" fill="none" stroke="${line}" stroke-width="9"/>
    <polygon points="${P([[0, 240], [180, 150], [180, 222], [0, 312]])}" fill="none" stroke="${line}" stroke-width="9"/>
    <g stroke="${line}" stroke-width="7"><line x1="40" y1="246" x2="40" y2="276"/><line x1="70" y1="231" x2="70" y2="261"/><line x1="100" y1="216" x2="100" y2="246"/></g>
    <polygon points="${P([[-180, 150], [-90, 105], [-205, 48], [-295, 93]])}" fill="none" stroke="${line}" stroke-width="9"/>
    <polygon points="${P([[180, 150], [90, 105], [205, 48], [295, 93]])}" fill="none" stroke="${line}" stroke-width="9"/>
    <polygon points="${P([[-180, 150], [0, 60], [180, 150], [0, 240]])}" fill="none" stroke="${line}" stroke-width="9"/>
    <ellipse cx="0" cy="150" rx="92" ry="46" fill="none" stroke="${accent}" stroke-width="8"/>
    <g stroke="${accent}" stroke-width="10"><line x1="-26" y1="133" x2="-26" y2="167"/><line x1="26" y1="133" x2="26" y2="167"/><line x1="-26" y1="150" x2="26" y2="150"/></g>
    <g stroke="${line}" stroke-width="8"><line x1="150" y1="165" x2="150" y2="10"/><line x1="128" y1="34" x2="172" y2="34"/></g>
    <circle cx="150" cy="6" r="11" fill="${line}"/>
    <g transform="translate(0 50)"><!-- drone, lowered toward the dock -->
    <g stroke="${line}" stroke-width="9" fill="none">
      <line x1="-42" y1="-189" x2="-112" y2="-168"/><line x1="42" y1="-189" x2="112" y2="-168"/>
      <line x1="-30" y1="-211" x2="-74" y2="-228"/><line x1="30" y1="-211" x2="74" y2="-228"/>
    </g>
    ${rotor(-74, -232)}${rotor(74, -232)}${rotor(-112, -172)}${rotor(112, -172)}
    <ellipse cx="0" cy="-196" rx="44" ry="22" fill="none" stroke="${line}" stroke-width="9"/>
    <circle cx="0" cy="-160" r="14" fill="${line}"/>
    </g>
  </g>`;
}

const wrap = (w, h, title, note, inner) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <title>${title}</title>
  <!-- ${note} -->
  ${inner}
</svg>`;

function back(mono) {
  // v2: illustration and wordmark set to the same visual width (about 800 px of the 1200 px artboard).
  const acc = mono ? C.ink : C.orange;
  const word = text(SANS, 'SECURITY', 146, 600, 1010, C.ink, 'middle', 10);
  const rule = `<rect x="${(600 - word.width / 2).toFixed(1)}" y="1046" width="${word.width.toFixed(1)}" height="10" fill="${acc}"/>`;
  const shift = text(MONO, 'DRONE SHIFT  \u00B7  24/7', 50, 600, 1140, acc, 'middle', 8);
  // dockDrone spans x -295..295 at scale 1, so scale = word width / 590 matches the two widths.
  const sc = +(word.width / 590).toFixed(3);
  return wrap(1200, 1600, 'FlytBase crew tee back: SECURITY / Drone shift 24/7',
    '1200x1600 artboard = 12 x 16 in. Transparent, prints on a charcoal tee. Text outlined.',
    dockDrone(600, 470 - 40 * sc, sc, C.ink, acc) + word.svg + rule + shift.svg);
}

function sleeve() {
  const t = text(MONO, 'PATROL LOG: AUTOMATED', 36, 400, 60, C.ink, 'middle', 4);
  return wrap(800, 90, 'FlytBase crew tee sleeve', '800x90 artboard = 4 x 0.45 in.', t.svg);
}

function front() {
  // Official FlytBase logo (white version, brand logo kit), unmodified, placed as artwork.
  const b64 = fs.readFileSync(logoPath).toString('base64');
  return wrap(1055, 251, 'FlytBase crew tee front: logo', 'Official logo, 3.5 in wide left chest.',
    `<image x="0" y="0" width="1055" height="251" href="data:image/svg+xml;base64,${b64}"/>`);
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'crew_tee_back.svg'), back(false));
fs.writeFileSync(path.join(outDir, 'crew_tee_back_1color.svg'), back(true));
fs.writeFileSync(path.join(outDir, 'crew_tee_sleeve.svg'), sleeve());
fs.writeFileSync(path.join(outDir, 'crew_tee_front_logo.svg'), front());
console.log('Wrote crew tee prints to', outDir);
