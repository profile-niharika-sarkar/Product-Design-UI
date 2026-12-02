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

// Each print is built from named layers so the same source drives the SVG and the layered PSD (make_psd.js).
const wrap = (w, h, title, note, inner) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <title>${title}</title>
  <!-- ${note} -->
  ${inner}
</svg>`;

function backLayers() {
  // Minimal back: one flight path in the mark's three face colours, landing on the nest. Then the line.
  const CX = 600, MY = 560, MW = 210;                     // mark centre and width
  const P = [[250, 150], [250, 400], [470, 380], [596, MY - 40]];   // cubic: from top-left down into the mark's top face
  const bez = t => { const u = 1 - t; return [0, 1].map(k => u*u*u*P[0][k] + 3*u*u*t*P[1][k] + 3*u*t*t*P[2][k] + t*t*t*P[3][k]); };
  const seg = (t0, t1, col, w, gap) => { const pts = []; for (let t = t0; t <= t1 + 1e-9; t += 0.01) pts.push(bez(Math.min(t, 1)));
    return `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="0 ${gap}"/>`; };
  const size = 136;
  const a = text(SERIF, 'Returning to ', size, 0, 0, C.white).width, b = text(SERIF_I, 'nest', size, 0, 0, C.white).width;
  const x0 = CX - (a + b) / 2;
  return [
    ['Flight path', 'Path orange', seg(0, 0.34, C.orange, 13, 30)],
    ['Flight path', 'Path violet', seg(0.34, 0.68, C.violet, 11, 25)],
    ['Flight path', 'Path blue', seg(0.68, 0.93, C.blue, 9, 20)],
    ['Flight path', 'Takeoff ring', `<circle cx="${P[0][0]}" cy="${P[0][1]}" r="15" fill="none" stroke="${C.orange}" stroke-width="6"/>`],
    ['Logo', 'NestGen mark (official, do not edit)', logo(CX, MY, MW)],
    ['Type (outlined)', 'Low battery.', text(SERIF, 'Low battery.', size, CX, 930, C.white, 'middle').svg],
    ['Type (outlined)', 'Returning to', text(SERIF, 'Returning to ', size, x0, 1060, C.white).svg],
    ['Type (outlined)', 'nest (orange italic)', text(SERIF_I, 'nest', size, x0 + a, 1060, C.orange).svg],
    ['Type (outlined)', 'NESTGEN SINCE 2022', text(MONO, 'NESTGEN  ·  SINCE 2022', 26, CX, 1190, C.white, 'middle', 6).svg],
  ];
}

function frontLayers() {
  return [
    ['Logo', 'NestGen mark (official, do not edit)', logo(300, 220, 220)],
    ['Type (outlined)', 'RETURN TO NEST', text(MONO, 'RETURN TO NEST', 44, 300, 470, C.white, 'middle', 4).svg],
    ['Type (outlined)', 'SINCE 2022 (orange)', text(MONO, 'SINCE 2022', 30, 300, 524, C.orange, 'middle', 4).svg],
  ];
}

function sleeveLayers() {
  return [['Type (outlined)', 'RAN OUT OF TIME TALKING', text(MONO, 'RAN OUT OF TIME TALKING', 36, 400, 60, C.white, 'middle', 3).svg]];
}

const PRINTS = [
  { key: 'back', file: 'tee_back_print.svg', w: 1200, h: 1600, inches: [12, 16], layers: backLayers(),
    title: 'NestGen tee back: Low battery. Returning to nest', note: '1200x1600 artboard = 12 x 16 in print area. Transparent: prints on a black tee.' },
  { key: 'front', file: 'tee_front_chest_print.svg', w: 600, h: 600, inches: [4, 4], layers: frontLayers(),
    title: 'NestGen tee front: left chest', note: '600x600 artboard = 4 x 4 in left-chest print. Official NestGen mark (nestgen.org favicon.svg), unmodified.' },
  { key: 'sleeve', file: 'tee_sleeve_print.svg', w: 800, h: 90, inches: [4, 0.45], layers: sleeveLayers(),
    title: 'NestGen tee sleeve', note: '800x90 artboard = 4 x 0.45 in sleeve print.' },
];

fs.mkdirSync(outDir, { recursive: true });
const layerDir = path.join(outDir, 'layers');
fs.mkdirSync(layerDir, { recursive: true });
for (const pr of PRINTS) {
  fs.writeFileSync(path.join(outDir, pr.file), wrap(pr.w, pr.h, pr.title, pr.note, pr.layers.map(l => l[2]).join('\n  ')));
  // Manifest for make_psd.js: one standalone SVG per layer, bottom-to-top order.
  const manifest = { key: pr.key, w: pr.w, h: pr.h, inches: pr.inches, layers: pr.layers.map(([group, name, svg], i) => {
    const f = `${pr.key}_${String(i).padStart(2, '0')}.svg`;
    fs.writeFileSync(path.join(layerDir, f), wrap(pr.w, pr.h, name, 'single layer', svg));
    return { group, name, file: f };
  }) };
  fs.writeFileSync(path.join(layerDir, `${pr.key}.json`), JSON.stringify(manifest, null, 2));
}
console.log('Wrote tee prints and layer manifests to', outDir);
