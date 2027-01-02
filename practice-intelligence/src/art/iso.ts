/**
 * A small kit for drawing isometric worlds as SVG text. Plain strings, so the app, the case study page and the
 * PDF all use the same pictures. Colours come from classes (`c-cyan`), which keep their meaning from the tokens:
 * cyan is the learner, violet the assistant, mint is proven, amber is a fault.
 */
export type Colour = 'slate' | 'deep' | 'blue' | 'cyan' | 'mint' | 'amber' | 'violet' | 'ink';
export type Point = [x: number, y: number, z: number];

export const width = 480;
export const height = 340;
const unit = 15;
const round = (value: number) => Math.round(value * 10) / 10;

/** x runs to the lower right, y to the lower left, z straight up. */
export const at = ([x, y, z]: Point): [number, number] => [round(width / 2 + (x - y) * 0.866 * unit), round(height * 0.56 + (x + y) * 0.5 * unit - z * unit)];
const spots = (points: Point[]) => points.map((point) => at(point).join(',')).join(' ');
const face = (shade: string, points: Point[]) => `<polygon class="${shade}" points="${spots(points)}"/>`;

/** Wraps shapes so that they move. `delay` in seconds keeps neighbours out of step. */
export const move = (how: string, inside: string, delay = 0) => `<g class="${how}"${delay ? ` style="--delay:${delay}s"` : ''}>${inside}</g>`;
export const tint = (colour: Colour, inside: string) => `<g class="c-${colour}">${inside}</g>`;

export const box = (colour: Colour, x: number, y: number, z: number, w: number, d: number, h: number) =>
  tint(
    colour,
    face('f2', [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]]) +
      face('f3', [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]]) +
      face('f1', [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]),
  );

/** Only edges: something planned, missing or still to come. */
export const ghost = (colour: Colour, x: number, y: number, z: number, w: number, d: number, h: number) =>
  tint(
    colour,
    `<polygon class="dash" points="${spots([[x, y, z + h], [x + w, y, z + h], [x + w, y, z], [x + w, y + d, z], [x, y + d, z], [x, y + d, z + h]])}"/>` +
      line([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y, z + h]], 'dash') +
      line([[x + w, y + d, z + h], [x + w, y + d, z]], 'dash'),
  );

export const line = (points: Point[], how = 'edge') => `<polyline class="${how}" points="${spots(points)}"/>`;

const corner = (x: number, y: number, z: number, r: number, i: number): Point => [x + r * Math.cos((i * Math.PI) / 3 + 0.26), y + r * Math.sin((i * Math.PI) / 3 + 0.26), z];

/** A pod: a hexagonal block, like the pods on the maps. */
export const pod = (colour: Colour, x: number, y: number, z = 0, r = 1.5, h = 1.3) => {
  const ring = [0, 1, 2, 3, 4, 5];
  const sides = ring
    .map((i) => ({ i, turn: ((i + 0.5) * Math.PI) / 3 + 0.26 }))
    .filter(({ turn }) => Math.cos(turn) + Math.sin(turn) > 0.02)
    .map(({ i, turn }) => face(Math.cos(turn) > Math.sin(turn) + 0.3 ? 'f3' : 'f2', [corner(x, y, z, r, i), corner(x, y, z, r, i + 1), corner(x, y, z + h, r, i + 1), corner(x, y, z + h, r, i)]))
    .join('');
  return tint(colour, sides + face('f1', ring.map((i) => corner(x, y, z + h, r, i))) + `<polygon class="edge" points="${spots(ring.map((i) => corner(x, y, z + h, r * 0.55, i)))}"/>`);
};
export const ghostPod = (colour: Colour, x: number, y: number, z = 0, r = 1.5) => tint(colour, `<polygon class="dash" points="${spots([0, 1, 2, 3, 4, 5].map((i) => corner(x, y, z, r, i)))}"/>`);

/** A disc or a drum. */
export const drum = (colour: Colour, x: number, y: number, z: number, r: number, h: number) => {
  const [cx, top] = at([x, y, z + h]);
  const rx = round(r * 1.2247 * unit);
  const ry = round(r * 0.7071 * unit);
  const fall = h * unit;
  return tint(colour, `<path class="f2" d="M${cx - rx} ${top}v${fall}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-fall}z"/><path class="f3" d="M${cx} ${top}v${fall + ry}a${rx} ${ry} 0 0 0 ${rx} ${-ry}v${-fall}z"/><ellipse class="f1" cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}"/>`);
};
export const ring = (colour: Colour, x: number, y: number, z: number, r: number, how = 'edge') => {
  const [cx, cy] = at([x, y, z]);
  return tint(colour, `<ellipse class="${how}" cx="${cx}" cy="${cy}" rx="${round(r * 1.2247 * unit)}" ry="${round(r * 0.7071 * unit)}"/>`);
};

export const ball = (colour: Colour, x: number, y: number, z: number, r: number) => {
  const [cx, cy] = at([x, y, z]);
  const size = r * unit;
  return tint(colour, `<circle class="f2" cx="${cx}" cy="${cy}" r="${round(size)}"/><circle class="f1" cx="${round(cx - size * 0.18)}" cy="${round(cy - size * 0.2)}" r="${round(size * 0.72)}"/><circle class="shine" cx="${round(cx - size * 0.38)}" cy="${round(cy - size * 0.42)}" r="${round(size * 0.2)}"/>`);
};

/** The learner, as a piece on a board. */
export const pawn = (x: number, y: number, z: number, colour: Colour = 'cyan') => {
  const [cx, cy] = at([x, y, z]);
  return tint(
    colour,
    `<ellipse class="shade" cx="${cx}" cy="${cy}" rx="13" ry="7"/><path class="f2" d="M${cx - 11} ${cy - 1}c0-8 5-11 6.500-24h9c1.500 13 6.500 16 6.500 24a11 6 0 0 1-22 0z"/><path class="f3" d="M${cx + 1} ${cy + 5}V${cy - 25}h3.500c1.500 13 6.500 16 6.500 24c0 3-4 6-10 6z"/><ellipse class="f1" cx="${cx}" cy="${cy - 25}" rx="7.500" ry="3.500"/><circle class="f2" cx="${cx}" cy="${cy - 34}" r="9"/><circle class="f1" cx="${cx - 1.5}" cy="${cy - 35.5}" r="6.800"/><circle class="shine" cx="${cx - 4}" cy="${cy - 38}" r="2"/>`,
  );
};

/** Ground to stand on: a slab with a lit edge, floating over its own glow. */
export const island = (w: number, d: number, x = -w / 2, y = -d / 2, glow: Colour = 'blue') => {
  const [cx, cy] = at([x + w / 2, y + d / 2, -3.4]);
  const halo = [1, 0.72, 0.45].map((size) => `<ellipse class="glow" cx="${cx}" cy="${cy}" rx="${round((w + d) * 6 * size)}" ry="${round((w + d) * 2 * size)}"/>`).join('');
  const grid: string[] = [];
  for (let i = 1; i < w; i += 1) grid.push(line([[x + i, y, 0], [x + i, y + d, 0]], 'grid'));
  for (let i = 1; i < d; i += 1) grid.push(line([[x, y + i, 0], [x + w, y + i, 0]], 'grid'));
  return tint(glow, halo) + box('deep', x + 0.5, y + 0.5, -1.5, w - 1, d - 1, 0.8) + box('deep', x, y, -0.7, w, d, 0.7) + grid.join('') + tint(glow, line([[x, y + d, 0], [x + w, y + d, 0], [x + w, y, 0]], 'rim'));
};

/** Light moving along a line. */
export const beam = (colour: Colour, points: Point[], { count = 2, time = 3, how = 'wire' } = {}) => {
  const path = points.map((point, i) => `${i ? 'L' : 'M'}${at(point).join(' ')}`).join('');
  const lights = Array.from({ length: count }, (_, i) => `<circle class="packet spark" r="3.200" style="offset-path:path('${path}');--time:${time}s;--delay:${round((i * time) / count)}s"/>`).join('');
  return tint(colour, `<path class="${how}" d="${path}"/>${lights}`);
};

/** A rack with a few blinking lights on its front. */
export const rack = (colour: Colour, x: number, y: number, z = 0, h = 4, light: Colour = 'mint') => {
  const rows = Array.from({ length: Math.floor(h / 0.9) }, (_, i) => {
    const level = z + 0.55 + i * 0.9;
    const [cx, cy] = at([x + 1.55, y + 2, level]);
    return line([[x + 0.3, y + 2, level], [x + 1.1, y + 2, level]], 'slot') + tint(light, `<circle class="spark blink" cx="${cx}" cy="${cy}" r="1.800" style="--delay:${round(i * 0.37)}s"/>`);
  });
  return box(colour, x, y, z, 2, 2, h) + rows.join('');
};

/** A standing screen facing the lower left, with lines of text. */
export const screen = (x: number, y: number, z: number, w: number, h: number, rows: [Colour, number][]) =>
  box('slate', x, y, z, w, 0.35, h) +
  face('glass', [[x + 0.2, y + 0.35, z + 0.2], [x + w - 0.2, y + 0.35, z + 0.2], [x + w - 0.2, y + 0.35, z + h - 0.2], [x + 0.2, y + 0.35, z + h - 0.2]]) +
  rows.map(([colour, length], i) => move('write', tint(colour, line([[x + 0.55, y + 0.35, z + h - 0.75 - i * 0.55], [x + 0.55 + length * (w - 1.1), y + 0.35, z + h - 0.75 - i * 0.55]], 'text')), 0.4 + i * 0.25)).join('');

/** The assistant. Always violet, always floating a little. */
export const robot = (x: number, y: number, z: number) => {
  const eye = (a: number) => {
    const [cx, cy] = at([x + a, y + 2.2, z + 1.35]);
    return `<ellipse class="eye" cx="${cx}" cy="${cy}" rx="2.600" ry="4.200"/>`;
  };
  return (
    ring('violet', x + 1.2, y + 1.1, z - 1.6, 1.3, 'shade') +
    move(
      'bob',
      tint('violet', line([[x + 1.2, y + 1.1, z + 2.3], [x + 1.2, y + 1.1, z + 3.2]], 'stem')) +
        move('beat', ball('violet', x + 1.2, y + 1.1, z + 3.4, 0.32)) +
        box('violet', x - 0.35, y + 0.6, z + 0.7, 0.35, 1, 0.9) +
        box('violet', x, y, z, 2.4, 2.2, 2.3) +
        face('glass', [[x + 0.3, y + 2.2, z + 0.7], [x + 2.1, y + 2.2, z + 0.7], [x + 2.1, y + 2.2, z + 1.95], [x + 0.3, y + 2.2, z + 1.95]]) +
        eye(0.75) +
        eye(1.65),
    )
  );
};

export const flag = (colour: Colour, x: number, y: number, z: number, h = 3.4) => {
  const [px, py] = at([x, y, z + h]);
  return tint('ink', line([[x, y, z], [x, y, z + h]], 'stem')) + tint(colour, `<path class="f1 wave" d="M${px} ${py}c9-4 14 4 25 0v16c-11 4-16-4-25 0z"/>`);
};

/** A cloud of soft balls, far behind everything. */
export const cloud = (x: number, y: number, size = 1) =>
  `<g class="drift-by" style="--delay:${round(-x / 40)}s"><path class="mist" d="M${x} ${y}h${62 * size}a${13 * size} ${13 * size} 0 0 0 2-${25.9 * size}a${20 * size} ${20 * size} 0 0 0-${37 * size}-${8 * size}a${15 * size} ${15 * size} 0 0 0-${25 * size} ${10 * size}a${12 * size} ${12 * size} 0 0 0-2 ${23.9 * size}z"/></g>`;

export const stars = (seed: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const spot = (factor: number, range: number) => Math.round(((i * factor + seed * 41) * 7919) % range);
    return `<circle class="star" cx="${spot(13, width)}" cy="${spot(29, 190)}" r="${i % 4 ? 1 : 1.600}" style="--delay:${(i % 7) * 0.5}s"/>`;
  }).join('');

/** A round magnifying glass held over a point. */
export const lens = (colour: Colour, x: number, y: number, z: number, r = 20) => {
  const [cx, cy] = at([x, y, z]);
  return tint(colour, `<path class="handle" d="M${cx + r * 0.72} ${cy + r * 0.72}l${r * 0.85} ${r * 0.85}"/><circle class="lens" cx="${cx}" cy="${cy}" r="${r}"/><path class="edge" d="M${cx - r * 0.55} ${cy - r * 0.2}a${r * 0.6} ${r * 0.6} 0 0 1 ${r * 0.45}-${r * 0.4}"/>`);
};

export const sign = (colour: Colour, x: number, y: number, z: number, text: string) => {
  const [cx, cy] = at([x, y, z]);
  return tint(colour, `<path class="bubble" d="M${cx - 17} ${cy - 30}h34a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5h-12l-5 6l-5-6h-12a5 5 0 0 1-5-5v-16a5 5 0 0 1 5-5z"/><text class="mark" x="${cx}" y="${cy - 11}" text-anchor="middle">${text}</text>`);
};
