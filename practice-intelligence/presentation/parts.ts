import { BadgeCheck, Box, Check, Eye, Lightbulb, ListChecks, Map, Search, ShieldCheck, Sparkles, Terminal, Timer, TriangleAlert, Wrench, type LucideIcon } from 'lucide-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { scenes, viewOf, type SceneName } from '../src/art/scenes.ts';
import { cloudPath, wordPath } from '../src/components/layout/kodekloudLogo.ts';

/** Diagrams shared by the case study page, the PDF and the Figma boards. Use one with <!-- part: name -->, and any picture from src/art with <!-- art: name -->. */
const list = (items: string[], item: (text: string, index: number) => string) => items.map(item).join('');

const art = (name: SceneName) => `<svg class="scene" viewBox="${viewOf(name)}" aria-hidden="true">${scenes[name]}</svg>`;
const window = (name: SceneName, small = false) => `<div class="sky still ${small ? 'thumb ' : ''}window" data-layer="Picture">${art(name)}</div>`;
const icon = (symbol: LucideIcon) => `<i class="icon">${renderToStaticMarkup(createElement(symbol, { size: 22, 'aria-hidden': true }))}</i>`;

const arrow = '<svg class="arrow" viewBox="0 0 32 16" aria-hidden="true"><path class="line-moving" d="M1 8h28" /><path d="M23 2l6 6-6 6" /></svg>';

const logo = `<span class="logo"><span class="sr-only">KodeKloud </span><svg viewBox="14 14 157 26" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="${cloudPath}" fill="url(#kk)" /><path fill-rule="evenodd" clip-rule="evenodd" d="${wordPath}" fill="#f7fbff" /><defs><linearGradient id="kk" x1="54.6364" y1="14.7626" x2="22.3263" y2="46.6964" gradientUnits="userSpaceOnUse"><stop stop-color="#A5FECB" /><stop offset="0.483932" stop-color="#12D8FA" /><stop offset="1" stop-color="#1FA2FF" /></linearGradient></defs></svg><b>Practice Intelligence</b><i>Independent concept</i></span>`;

const loop = `<ol class="loop">${list(
  ['Learn|A short lesson on one idea|Puts the idea on the learner’s map, as “not proven”', 'Practise|A broken system that needs that idea|The terminal, the checks and the assistant share one state', 'Prove|A result, and how much help it took|The idea turns to “proven”, and the next step changes'],
  (text, i) => {
    const [name, what, effect] = text.split('|');
    return `<li>${window((['climb', 'release-never-live', 'summit'] as const)[i]!)}<h3>${name}</h3><p>${what}</p><p class="dim">${effect}</p></li>`;
  },
)}</ol>`;

const group = (question: string, name: string, pages: [SceneName, string, string?][]) =>
  `<section class="group" data-layer="${name}"><h3>${name}</h3><p class="dim">${question}</p><ul>${pages
    .map(([scene, page, below]) => `<li>${window(scene, true)}<div><b>${page}</b>${below ? `<span>${below}</span>` : ''}</div></li>`)
    .join('')}</ul></section>`;

const sitemap = `<div class="sitemap">${
  group('What do I do?', 'Learn and practise', [
    ['voyage', 'Overview', 'The journey, and the gap map'],
    ['climb', 'My Learning', 'Paths → modules → lesson'],
    ['lab', 'Practice Labs', 'Sandbox. No goal, no score'],
    ['arena', 'Challenges', 'For you · All → briefing → playground → result'],
    ['assistant', 'AI Assistant', 'The same conversation as in the playground'],
  ]) +
  group('How am I doing?', 'Progress', [
    ['summit', 'Skill Assessment', 'What you’ve proven, idea by idea'],
    ['pulse', 'Learning Analytics', 'Habits, and whether you need less help'],
  ]) +
  group('How is this set up?', 'Account', [['console', 'Profile & Settings', 'Hint offers, motion, terminal text size']])
}</div>`;

const steps: [LucideIcon, string, string, string][] = [
  [Terminal, 'Run a command', 'Typed, or tapped on a phone', ''],
  [TriangleAlert, 'A known fault shows', 'In the output, not before', 'fault'],
  [Eye, 'See why', 'Meaning first. The fix isn’t given away', 'ai'],
  [Lightbulb, 'Open a hint', 'Where to look → what to compare → how to fix it', 'ai'],
  [Wrench, 'Apply the fix', 'The learner types it', ''],
  [ListChecks, 'Validate', 'Checks the result, whatever the route', ''],
  [BadgeCheck, 'Proven', 'Score explained, map updated', 'proven'],
];
const flow = `<div class="flow"><div class="flow-row">${steps
  .map(([symbol, name, note, kind]) => `<div class="node ${kind}">${icon(symbol)}<b>${name}</b><span>${note}</span></div>`)
  .join(arrow)}</div><p class="back"><b>If a check fails</b> it says which one and how to look into it, and the learner is back at the command line. Nothing is lost and nothing is deducted.</p></div>`;

const stages = ['Return', 'Learn', 'Cross over', 'Attempt', 'Get stuck', 'Recover', 'Prove', 'Continue'];
const feelings = ['Neutral', 'Confident', 'Hesitant', 'Focused', 'Anxious', 'Relieved', 'Sure', 'Proud'];
const heights = [90, 50, 112, 72, 168, 84, 58, 22];
const answers = ['One main action', 'Short lesson, clear end', 'Offer on the same page', 'First command shown', 'Plain explanation beside the terminal', 'One hint at a time', 'Name the failed check', 'Show what changed'];
const point = (i: number) => 100 + i * 200;
const curve = heights.map((y, i) => (i ? `C${point(i) - 100} ${heights[i - 1]} ${point(i) - 100} ${y} ${point(i)} ${y}` : `M${point(0)} ${y}`)).join('');
/** The learner's face at each stage: eyes and a mouth that follow how they feel. */
const mouths = ['h8', 'q4 4 8 0', 'q4-1.500 8 0', 'h8', 'q4-5 8 0', 'q4 4 8 0', 'q4 4 8 0', 'q4 7 8 0z'];
const face = (i: number) => {
  const mood = i === 4 ? 'low' : i === 7 ? 'high' : '';
  return `<g transform="translate(${point(i)} ${heights[i]})"><g class="feeling ${mood}" style="--delay:${i * 0.3}s">${mood ? '<circle class="aura" r="30" />' : ''}<circle class="head" r="19" /><circle class="light" cx="-3" cy="-4" r="13" /><ellipse class="face-eye" cx="-6" cy="-3" rx="2" ry="3.200" /><ellipse class="face-eye" cx="6" cy="-3" rx="2" ry="3.200" /><path class="mouth" d="M-4 ${i === 4 ? 9 : 6}${mouths[i]}" /></g></g>`;
};
const light = [0, 1, 2].map((i) => `<circle class="packet" r="6" style="offset-path:path('${curve}');--time:9s;--delay:${i * 3}s" />`).join('');
const journey = `<div class="journey" tabindex="0" role="group" aria-label="The learner’s evening, stage by stage"><ol>${list(stages, (stage) => `<li><b>${stage}</b></li>`)}</ol><svg viewBox="0 -20 1600 240" role="img" aria-label="Confidence falls at “cross over”, is lowest at “get stuck” and highest at “continue”."><defs><linearGradient id="evening" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#12D8FA" /><stop offset="0.45" stop-color="#FFB547" /><stop offset="0.65" stop-color="#FFB547" /><stop offset="1" stop-color="#4ADE9F" /></linearGradient></defs><path class="ground" d="${curve}V220H${point(0)}Z" /><path class="road line-drawn" pathLength="1" d="${curve}" />${light}${heights.map((_, i) => face(i)).join('')}</svg><ol>${list(feelings, (feeling, i) => `<li><b>${feeling}</b><span>${answers[i]}</span></li>`)}</ol></div>`;

const points: [LucideIcon, string, string, string][] = [
  [ShieldCheck, '50', 'Correct result', 'Share of checks passed'],
  [Sparkles, '25', 'Independence', 'Less for each hint opened'],
  [Search, '15', 'Diagnosis', 'Looked at the evidence before fixing'],
  [Timer, '10', 'Pace', 'Within the suggested time'],
];
const score = `<figure class="score"><div>${points
  .map(([symbol, worth, name, rule]) => `<p style="flex-grow:${worth}">${icon(symbol)}<strong>${worth}</strong><b>${name}</b><span>${rule}</span></p>`)
  .join('')}</div><figcaption>Errors, failed checks, resets and questions cost nothing.</figcaption></figure>`;

const readers: [LucideIcon, string, string, string][] = [
  [Terminal, 'Terminal', 'Realistic output', ''],
  [Check, 'Checklist', 'The same checks Validate runs', 'proven'],
  [Map, 'Phase', 'Look around, find, fix, prove', ''],
  [Lightbulb, 'Assistant', 'The fault, and hints for it', 'ai'],
  [Box, 'Skill map', 'Changes when it’s solved', 'proven'],
];
const engine = `<div class="engine"><div class="node">${window('trace')}<b>A typed line</b><span>or a tapped part, or a hint’s command</span></div>${arrow}<div class="node core">${window('cluster')}<b>One simulated cluster</b><span>Files, pods, services and a clock. Nothing on screen is a canned reply</span></div>${arrow}<ul>${readers
  .map(([symbol, name, note, kind]) => `<li class="node ${kind}">${icon(symbol)}<b>${name}</b><span>${note}</span></li>`)
  .join('')}</ul></div>`;

const cast: [SceneName, string, string, string, string][] = [
  ['learner', 'accent', 'Cyan', 'Your action', 'The next step, selection, focus'],
  ['helper', 'ai', 'Violet', 'The assistant', 'And nothing else'],
  ['proven', 'success', 'Mint', 'Proven', 'Passed checks, proven ideas'],
  ['fault', 'warning', 'Amber', 'A gap or a fault', 'Learned but not proven, or broken'],
];
const colours = `<ul class="meanings">${cast
  .map(([scene, token, name, job, use]) => `<li style="--c:var(--color-${token})">${art(scene)}<b>${name}</b><strong>${job}</strong><span>${use}</span></li>`)
  .join('')}</ul>`;

const troubles: [SceneName, string][] = [
  ['release-never-live', 'The release that never went live'], ['crash-loop', 'The container that keeps restarting'], ['scale-for-the-sale', 'Scale up before the sale'], ['missing-setting', 'The setting that isn’t there'],
  ['container-exits', 'The container that exits at once'], ['slim-image', 'Cut an image down to size'], ['disk-full', 'No space left on device'], ['permission-denied', 'Permission denied'],
  ['dns-lookup', 'The name that won’t resolve'], ['private-subnet', 'The server with no way out'], ['stuck-pipeline', 'The pipeline that stopped at tests'], ['first-pod-check', 'Run and inspect a pod'],
];
const gallery = `<ul class="gallery">${troubles.map(([scene, name]) => `<li>${window(scene)}<b>${name}</b></li>`).join('')}</ul>`;

const parts: Record<string, string> = { logo, loop, sitemap, flow, journey, score, engine, colours, gallery };

export const presentationParts = (): Plugin => ({
  name: 'presentation-parts',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html
        .replace(/<!-- art: ([\w-]+) -->/g, (_, name: string) => {
          if (!Object.hasOwn(scenes, name)) throw new Error(`There is no picture called “${name}”.`);
          return art(name as SceneName);
        })
        .replace(/<!-- part: (\w+) -->/g, (_, name: string) => {
        const part = parts[name];
        if (!part) throw new Error(`There is no presentation part called “${name}”.`);
        return part;
      }),
  },
});
