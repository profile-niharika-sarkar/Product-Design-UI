import { ball, beam, box, cloud, drum, flag, ghost, ghostPod, island, lens, line, move, pawn, pod, rack, ring, robot, screen, sign, stars, tint } from './iso.ts';

const sky = (seed: number) => stars(seed) + cloud(40 + seed * 9, 84, 0.8) + cloud(350 - seed * 7, 60, 0.6);
const rise = (inside: string, delay: number) => move('rise', inside, delay);

/** Every picture in the product. Written back to front, as a painter would. */
export const scenes = {
  // Pages
  climb:
    sky(1) + island(13, 9) +
    [0, 1, 2, 3, 4].map((i) => rise(box(i < 3 ? 'mint' : i === 3 ? 'cyan' : 'slate', 3.4 - i * 2.1 + 0, -3, 0, 2.1, 5, 0.9 + (4 - (4 - i)) * 1.05), 0.1 * i)).reverse().join('') +
    flag('mint', -4, -0.6, 5.1) + move('hop', pawn(-1.9, -0.4, 4.05)) + rise(box('blue', 3.8, 2.6, 0, 2, 1.5, 0.5) + box('slate', 3.9, 2.5, 0.5, 1.8, 1.5, 0.45) + box('cyan', 3.7, 2.7, 0.95, 1.9, 1.3, 0.4), 0.5),
  lab:
    sky(2) + island(12, 11, undefined, undefined, 'cyan') +
    beam('mint', [[-3, 3.4, 0.1], [0, 3.4, 0.1], [0, -2.4, 0.1]], { time: 2.6 }) +
    rise(rack('slate', -4, -4, 0, 3.6), 0.1) + rise(pod('mint', 1, -2.4, 0, 1.5, 1.4), 0.25) + rise(pod('mint', 3.3, 0.6, 0, 1.5, 1.4), 0.35) +
    move('bob', pod('cyan', -0.4, 1, 2.2, 1.1, 0.9), 0.4) + ring('cyan', -0.4, 1, 0.02, 1.2, 'shade') + move('hop', pawn(-3.4, 3.4, 0)) +
    `<path class="dome" d="M128 196a112 118 0 0 1 224 0a112 62 0 0 1-224 0z"/><path class="gleam" d="M150 150a92 96 0 0 1 44-52"/>`,
  arena:
    sky(3) + island(12, 11, undefined, undefined, 'amber') +
    ring('cyan', 1.6, 1.8, 0.02, 3.4, 'edge') + ring('cyan', 1.6, 1.8, 0.02, 2.2, 'edge') + ring('cyan', 1.6, 1.8, 0.02, 1, 'edge') +
    rise(rack('slate', -4.6, -4.2, 0, 5, 'mint'), 0.1) + rise(rack('slate', -2, -4.6, 0, 3.4, 'amber'), 0.2) +
    box('slate', 1.1, -4.2, 0, 2.4, 2.4, 1.2) + ghost('amber', 1.1, -4.2, 1.2, 2.4, 2.4, 1.5) + move('hover', box('amber', 1.5, -4, 4, 2.4, 2.4, 1.5)) +
    beam('amber', [[-0.9, -2.6, 0.05], [-0.9, 1.8, 0.05], [1.6, 1.8, 0.05]], { time: 2.4, how: 'wire torn' }) + move('hop', pawn(1.6, 1.8, 0)),
  assistant:
    sky(4) + island(12, 9, undefined, undefined, 'violet') +
    rise(screen(-4.4, -2.6, 0, 6.4, 4.6, [['cyan', 0.45], ['ink', 0.8], ['amber', 0.6], ['ink', 0.9], ['ink', 0.5]]), 0.1) +
    robot(2.4, -0.6, 1.7) + move('hop', pawn(-2.6, 2.6, 0)) + move('pop', sign('cyan', -2.6, 2.6, 2.9, '?'), 0.8) + move('pop', sign('violet', 3.6, 0.5, 7.4, '…'), 1.5),
  summit:
    sky(5) + island(13, 9, undefined, undefined, 'mint') +
    ([['mint', 5, 0], ['mint', 3.8, 1], ['amber', 2.8, 2], ['mint', 2.2, 3], ['amber', 1.5, 4], ['slate', 0.8, 5]] as const)
      .map(([colour, h, i]) => rise(pod(colour, -4.2 + i * 1.75, i % 2 ? 1.5 : -1.7, 0, 1.25, h), 0.08 * i) + (i < 2 ? move('bob', ball('mint', -4.2 + i * 1.75, i % 2 ? 1.5 : -1.7, h + 1.2, 0.42), i * 0.4) : ''))
      .join('') + move('hop', pawn(3.2, 3.4, 0)),
  pulse:
    sky(6) + island(13, 8) +
    [1.2, 2, 1.6, 3, 2.6, 4.2].map((h, i) => rise(box(i % 2 ? 'blue' : 'mint', -5.4 + i * 1.85, -3, 0, 1.3, 1.5, h), 0.08 * i)).join('') +
    beam('cyan', [[-4.7, 2.6, 0.5], [-2.9, 2.6, 1.3], [-1, 2.6, 0.9], [0.8, 2.6, 2.1], [2.6, 2.6, 1.8], [4.5, 2.6, 3.5]], { time: 3.6, how: 'wire thick' }) +
    [[-4.7, 0.5], [-2.9, 1.3], [-1, 0.9], [0.8, 2.1], [2.6, 1.8], [4.5, 3.5]].map(([x, z]) => ball('cyan', x!, 2.6, z!, 0.26)).join(''),
  console:
    sky(7) + island(12, 9) + rise(box('slate', -4.4, -2.8, 0, 8.8, 5.6, 1.3), 0.1) +
    [0, 1, 2].map((i) => line([[-3.4 + i * 1.9, -2, 1.3], [-3.4 + i * 1.9, 1.8, 1.3]], 'groove') + move(i % 2 ? 'slide back' : 'slide', box(i === 1 ? 'mint' : 'cyan', -3.85 + i * 1.9, -0.9 + i * 0.6, 1.3, 0.9, 0.7, 0.55), i * 0.5)).join('') +
    drum('blue', 2.7, -1, 1.3, 0.95, 0.6) + line([[2.7, -1, 1.9], [2.7, -0.25, 1.9]], 'stem') + move('beat', ball('mint', 1.9, 1.6, 1.7, 0.36)) + move('beat', ball('amber', 3.3, 1.6, 1.7, 0.36), 0.7) + move('hop', pawn(-4.9, 3.6, 0)),
  lost:
    sky(8) + island(5, 6, -7.6, -3) + island(5, 6, 2.8, -3, 'mint') +
    box('slate', -2.6, -0.8, -0.5, 1, 1.6, 0.4) + move('sway', box('slate', -1.1, -0.8, -1, 0.9, 1.6, 0.4), 0.2) + move('sway', box('slate', 0.5, -0.8, -0.6, 0.9, 1.6, 0.4), 0.9) +
    flag('mint', 5.4, -1.2, 0) + rise(pod('slate', -6, -1.2, 0, 1, 1.6), 0.1) + move('hop', pawn(-3.6, 0.4, 0)) + move('pop', sign('cyan', -3.6, 0.4, 2.9, '?'), 0.7),

  // The whole idea in one picture: learn, practise, prove
  voyage:
    stars(1) + stars(5) + cloud(-90, 70, 0.9) + cloud(180, 40, 0.7) + cloud(480, 84, 0.9) +
    beam('cyan', [[-10, 10, -0.2], [0, 0, -0.2]], { count: 3, time: 4, how: 'wire torn' }) + beam('mint', [[0, 0, -0.2], [10.5, -10.5, -0.2]], { count: 3, time: 4, how: 'wire torn' }) +
    island(8, 8, 6.5, -14.5, 'mint') + rise(pod('mint', 8.4, -12.6, 0, 1.3, 3.6), 0.5) + rise(pod('mint', 11.4, -12.2, 0, 1.3, 2.4), 0.6) + rise(pod('mint', 8.6, -9.2, 0, 1.3, 1.5), 0.7) + flag('mint', 11.6, -9.4, 0, 4) +
    island(8, 8, -4, -4, 'amber') + rise(rack('slate', -3, -3.2, 0, 4.4, 'amber'), 0.3) + ghost('amber', 0.6, -2.8, 0, 2.2, 2.2, 1.5) + move('hover', box('amber', 0.8, -2.6, 3, 2.2, 2.2, 1.5)) + robot(-2.4, 0.8, 1.6) +
    island(8, 8, -14, 6, 'cyan') + rise(screen(-13, 7, 0, 5.4, 3.8, [['cyan', 0.5], ['ink', 0.85], ['ink', 0.65], ['cyan', 0.3]]), 0.1) + rise(box('blue', -8.9, 11.4, 0, 2, 1.5, 0.5) + box('slate', -8.8, 11.3, 0.5, 1.8, 1.5, 0.45) + box('cyan', -9, 11.5, 0.95, 1.9, 1.3, 0.4), 0.2) + move('hop', pawn(-10.4, 11.4, 0)),

  // What a path or a module is about
  cluster:
    sky(2) + island(12, 11) + [[-3, -3], [3, -2.6], [-2.8, 3], [3, 3]].map(([x, y], i) => beam('cyan', [[0, 0, 0.1], [x!, y!, 0.1]], { count: 1, time: 2 + i * 0.3 })).join('') +
    rise(pod('blue', -3, -3, 0, 1.6, 1.6), 0.1) + rise(pod('blue', 3, -2.6, 0, 1.6, 1.3), 0.2) + move('bob', pod('cyan', 0, 0, 1, 2, 1.5)) + rise(pod('mint', -2.8, 3, 0, 1.6, 1.2), 0.3) + rise(pod('blue', 3, 3, 0, 1.6, 1.5), 0.4),
  trace:
    sky(3) + island(12, 9, undefined, undefined, 'amber') + rise(screen(-4.8, -3, 0, 8.6, 5.2, [['cyan', 0.4], ['ink', 0.75], ['amber', 0.55], ['ink', 0.85], ['ink', 0.6], ['cyan', 0.25]]), 0.1) +
    rise(pod('amber', 4, 1.4, 0, 1.4, 1.3), 0.3) + move('search', lens('cyan', -0.6, -1.4, 3, 25)) + move('hop', pawn(-3, 2.8, 0)),
  containers:
    sky(4) + island(12, 9) + [['blue', -4.4, -3, 0], ['slate', -4.4, -0.2, 0], ['mint', -4.2, -1.8, 2]].map(([c, x, y, z], i) => rise(crate(c as 'blue', x as number, y as number, z as number), 0.12 * i)).join('') +
    beam('cyan', [[3.6, -3.4, 0.05], [3.6, 3.4, 0.05]], { time: 2 }) + move('hop', pawn(3.6, 1.6, 0)),
  network:
    sky(5) + island(13, 10, undefined, undefined, 'mint') + beam('mint', [[-5, 3.4, 0.1], [-1.4, 3.4, 0.1], [-1.4, 0, 0.1]], { time: 2.4 }) +
    [[3.4, -3.4], [4, 0], [3.4, 3.2]].map(([x, y], i) => beam('mint', [[-1.4, 0, 0.1], [1.2, 0, 0.1], [1.2, y!, 0.1], [x!, y!, 0.1]], { count: 1, time: 2.4 + i * 0.4 })).join('') +
    rise(pod('mint', 3.4, -3.4, 0, 1.4, 1.5), 0.3) + rise(drum('blue', -1.4, 0, 0, 1.5, 1), 0.1) + move('bob', drum('cyan', -1.4, 0, 1.6, 1.1, 0.45)) + rise(pod('mint', 4, 0, 0, 1.4, 1.5), 0.4) + rise(pod('mint', 3.4, 3.2, 0, 1.4, 1.5), 0.5) + move('hop', pawn(-5, 3.4, 0)),

  // The cast: what each colour means
  learner: island(5, 5, undefined, undefined, 'cyan') + ring('cyan', 0, 0, 0.02, 1.6) + move('hop', pawn(0, 0, 0)),
  helper: island(5, 5, undefined, undefined, 'violet') + robot(-1.2, -1.1, 1.4),
  proven: island(5, 5, undefined, undefined, 'mint') + rise(pod('mint', -0.4, 0, 0, 1.5, 1.5), 0.1) + flag('mint', -0.4, 0, 1.5, 3),
  fault: island(5, 5, undefined, undefined, 'amber') + ghost('amber', -1, -1, 0, 2, 2, 2) + move('hover', box('amber', -1, -1, 1.6, 2, 2, 2)),

  // Challenges: each shows its trouble
  'release-never-live':
    sky(1) + island(12, 9, undefined, undefined, 'amber') + [-3.2, 0, 3.2].map((x) => ghostPod('slate', x, -2, 0, 1.6)).join('') +
    beam('amber', [[-4.6, 2.6, 0.1], [0, 2.6, 0.1], [0, 1, 0.1]], { count: 1, time: 2.2, how: 'wire torn' }) + [-3.2, 0, 3.2].map((x, i) => move('hover', pod('amber', x, -2, 2.6, 1.5, 1.2), i * 0.4)).join('') + move('hop', pawn(-4.6, 2.6, 0)),
  'crash-loop':
    sky(2) + island(10, 9, undefined, undefined, 'amber') + ring('amber', 0, 0, 0.02, 3.7, 'dash turning') + ring('amber', 0, 0, 0.02, 2.8, 'edge') + move('jolt', pod('amber', 0, 0, 0, 1.9, 2.2)) + move('pop', sign('amber', 0, 0, 4.4, '↻'), 0.6),
  'scale-for-the-sale':
    sky(3) + island(13, 8, undefined, undefined, 'mint') + [0, 1, 2, 3, 4].map((i) => (i < 2 ? rise(pod('mint', -4.6 + i * 2.3, 0, 0, 1.2, 1.5), i * 0.1) : ghostPod('mint', -4.6 + i * 2.3, 0, 0, 1.2) + move('grow', pod('cyan', -4.6 + i * 2.3, 0, 0, 1.2, 1.5), i * 0.5))).join('') +
    beam('cyan', [[-5.4, 3, 0.05], [5.4, 3, 0.05]], { count: 5, time: 2.4 }),
  'first-pod-check': sky(4) + island(10, 9) + rise(pod('mint', 0, 0, 0, 2.2, 1.9), 0.1) + move('search', lens('cyan', 0, 0, 3, 30)) + move('hop', pawn(-3.4, 2.8, 0)),
  'missing-setting':
    sky(5) + island(11, 9, undefined, undefined, 'amber') + [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => (i === 1 && j === 1 ? ghost('amber', -1.1, -1.5, 2.2, 2.2, 2.2, 2.2) : rise(box((i + j) % 2 ? 'slate' : 'blue', -3.3 + i * 2.2, -1.5, j * 2.2, 2.2, 2.2, 2.2), 0.05 * (i + j))))).join('') +
    move('hover', box('amber', 3.2, 2, 1, 1.7, 1.7, 1.7)),
  'container-exits': sky(6) + island(12, 9, undefined, undefined, 'amber') + rise(crate('blue', -4.4, -2.6, 0, 6), 0.1) + move('exit', box('amber', 1.8, -1.9, 0.1, 1.5, 1.5, 1.5)) + line([[2.6, 2, 0.02], [4.8, 2, 0.02]], 'dash') + move('hop', pawn(-2.6, 2.8, 0)),
  'slim-image':
    sky(7) + island(12, 9) + [0, 1, 2, 3, 4, 5].map((i) => rise(box(i % 2 ? 'slate' : 'blue', -4.6, -2.4, i * 0.85, 3.8, 3.8, 0.7), i * 0.07)).join('') + beam('cyan', [[-0.4, 0, 0.1], [2, 0, 0.1]], { count: 2, time: 1.6 }) +
    [0, 1].map((i) => rise(box('mint', 2.2, -1, i * 0.85, 2.4, 2.4, 0.7), 0.5 + i * 0.1)).join(''),
  'disk-full':
    sky(8) + island(11, 9, undefined, undefined, 'amber') + [0, 1, 2].map((i) => rise(drum(i === 2 ? 'amber' : 'slate', -0.5, -0.5, i * 1.35, 2.4, 1.15), i * 0.1)).join('') +
    [[-1.4, -0.9, 4.2], [0, -1.3, 4.2], [-0.6, 0.2, 4.2], [-0.5, -0.6, 5.3]].map(([x, y, z], i) => move('bob', box(i % 2 ? 'blue' : 'amber', x!, y!, z!, 1.1, 1.1, 1.1), i * 0.3)).join('') + box('blue', 3.2, 1.6, 0, 1.1, 1.1, 1.1),
  'permission-denied':
    sky(1) + island(11, 9, undefined, undefined, 'amber') + rise(box('slate', -3.6, -2.4, 0, 6.4, 3.4, 2.6), 0.1) + box('blue', -3.6, 1, 0, 6.4, 0.3, 2.2) + tint('amber', `<path class="shackle" d="M196 176v-20a16 16 0 0 1 32 0v32"/>`) + move('jolt', box('amber', -1.7, 1.4, 0.7, 2.6, 0.7, 2)) + move('hop', pawn(3.8, 3, 0)),
  'dns-lookup':
    sky(2) + island(13, 9, undefined, undefined, 'amber') + beam('amber', [[-3.8, 0, 0.1], [3.8, 0, 0.1]], { count: 2, time: 2.6, how: 'wire torn' }) + rise(rack('blue', -5, -1, 0, 3.2), 0.1) + rise(rack('blue', 3, -1, 0, 3.2), 0.2) +
    tint('ink', line([[0, 1.6, 0], [0, 1.6, 3.4]], 'stem')) + move('pop', sign('amber', 0, 1.6, 3, '???'), 0.5),
  'private-subnet':
    sky(3) + island(12, 11, undefined, undefined, 'amber') + box('slate', -4, -4, 0, 8, 0.5, 2) + box('slate', -4, -3.5, 0, 0.5, 7, 2) + rise(rack('blue', -1, -1, 0, 4, 'amber'), 0.2) + beam('amber', [[1, 0, 0.1], [3.4, 0, 0.1]], { count: 2, time: 1.8, how: 'wire torn' }) +
    box('slate', 3.5, -3.5, 0, 0.5, 7, 1.3) + box('slate', -4, 3.5, 0, 8, 0.5, 1.3) + cloud(372, 120, 0.8),
  'stuck-pipeline':
    sky(4) + island(14, 7, undefined, undefined, 'amber') + box('slate', -6, -0.9, 0, 12, 1.9, 0.6) + line([[-6, 1, 0.3], [6, 1, 0.3]], 'belt') +
    move('ride', box('mint', -5.4, -0.6, 0.6, 1.2, 1.2, 1.2)) + rise(arch('mint', -2.6), 0.1) + move('jolt', box('amber', 0, -0.6, 0.6, 1.2, 1.2, 1.2)) + rise(arch('amber', 1.4), 0.2) + ghost('slate', 4, -0.6, 0.6, 1.2, 1.2, 1.2),
} satisfies Record<string, string>;

export type SceneName = keyof typeof scenes;

/** The part of the drawing that is shown. */
const views: Partial<Record<SceneName, string>> = { voyage: '-150 0 780 320', learner: '150 90 180 170', helper: '150 90 180 170', proven: '150 90 180 170', fault: '150 90 180 170' };
export const viewOf = (name: SceneName) => views[name] ?? '50 20 380 290';

/** A shipping container: a long box with ribs. */
function crate(colour: 'blue' | 'slate' | 'mint', x: number, y: number, z: number, w = 5.4) {
  const ribs = Array.from({ length: Math.floor(w / 0.7) }, (_, i) => line([[x + 0.5 + i * 0.7, y + 2.4, z + 0.3], [x + 0.5 + i * 0.7, y + 2.4, z + 1.7]], 'slot'));
  return box(colour, x, y, z, w, 2.4, 2) + ribs.join('');
}

/** A gate over the pipeline's belt. */
function arch(colour: 'mint' | 'amber', x: number) {
  return box('slate', x, -1.6, 0, 0.6, 0.6, 3.2) + box(colour, x, -1.6, 2.8, 0.6, 3.4, 0.6) + box('slate', x, 1.2, 0, 0.6, 0.6, 2.8);
}

/** Which picture introduces each path and module. */
export const sceneFor: Record<string, SceneName> = {
  kubernetes: 'cluster',
  troubleshooting: 'trace',
  containers: 'containers',
  'core-concepts': 'cluster',
  'running-applications': 'scale-for-the-sale',
  'connecting-applications': 'network',
  'configuring-applications': 'missing-setting',
  'finding-the-cause': 'trace',
  'restoring-service': 'release-never-live',
  'how-containers-run': 'container-exits',
  'building-images': 'slim-image',
};
