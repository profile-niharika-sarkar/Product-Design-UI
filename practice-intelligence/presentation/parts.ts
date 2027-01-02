import type { Plugin } from 'vite';
import { cloudPath, wordPath } from '../src/components/layout/kodekloudLogo.ts';

/** Diagrams shared by the case study page, the PDF and the Figma boards. Use one with <!-- part: name -->. */
const list = (items: string[], item: (text: string, index: number) => string) => items.map(item).join('');

const arrow = '<svg class="arrow" viewBox="0 0 32 16" aria-hidden="true"><path d="M1 8h28M23 2l6 6-6 6" /></svg>';

const logo = `<span class="logo"><span class="sr-only">KodeKloud </span><svg viewBox="14 14 157 26" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="${cloudPath}" fill="url(#kk)" /><path fill-rule="evenodd" clip-rule="evenodd" d="${wordPath}" fill="#f7fbff" /><defs><linearGradient id="kk" x1="54.6364" y1="14.7626" x2="22.3263" y2="46.6964" gradientUnits="userSpaceOnUse"><stop stop-color="#A5FECB" /><stop offset="0.483932" stop-color="#12D8FA" /><stop offset="1" stop-color="#1FA2FF" /></linearGradient></defs></svg><b>Practice Intelligence</b><i>Independent concept</i></span>`;

const loop = `<ol class="loop">${list(
  ['Learn|A short lesson on one idea|Puts the idea on the learner’s map, as “not proven”', 'Practise|A broken system that needs that idea|The terminal, the checks and the assistant share one state', 'Prove|A result, and how much help it took|The idea turns to “proven”, and the next step changes'],
  (text) => {
    const [name, what, effect] = text.split('|');
    return `<li><h3>${name}</h3><p>${what}</p><p class="dim">${effect}</p></li>`;
  },
)}</ol>`;

const group = (question: string, name: string, pages: [string, string?][]) =>
  `<section class="group" data-layer="${name}"><h3>${name}</h3><p class="dim">${question}</p><ul>${pages
    .map(([page, below]) => `<li><b>${page}</b>${below ? `<span>${below}</span>` : ''}</li>`)
    .join('')}</ul></section>`;

const sitemap = `<div class="sitemap">${
  group('What do I do?', 'Learn and practise', [
    ['Overview', 'One next step, and the gap map'],
    ['My Learning', 'Paths → modules → lesson'],
    ['Practice Labs', 'Sandbox. No goal, no score'],
    ['Challenges', 'For you · All → briefing → playground → result'],
    ['AI Assistant', 'The same conversation as in the playground'],
  ]) +
  group('How am I doing?', 'Progress', [
    ['Skill Assessment', 'What you’ve proven, idea by idea'],
    ['Learning Analytics', 'Habits, and whether you need less help'],
  ]) +
  group('How is this set up?', 'Account', [['Profile & Settings', 'Hint offers, motion, terminal text size']])
}</div>`;

const flow = `<div class="flow"><div class="flow-row">${[
  ['Run a command', 'Typed, or tapped on a phone', ''],
  ['A known fault shows', 'In the output, not before', 'fault'],
  ['See why', 'Meaning first. The fix isn’t given away', 'ai'],
  ['Open a hint', 'Where to look → what to compare → how to fix it', 'ai'],
  ['Apply the fix', 'The learner types it', ''],
  ['Validate', 'Checks the result, whatever the route', ''],
  ['Proven', 'Score explained, map updated', 'proven'],
]
  .map(([name, note, kind]) => `<div class="node ${kind}"><b>${name}</b><span>${note}</span></div>`)
  .join(arrow)}</div><p class="back"><b>If a check fails</b> it says which one and how to look into it, and the learner is back at the command line. Nothing is lost and nothing is deducted.</p></div>`;

const stages = ['Return', 'Learn', 'Cross over', 'Attempt', 'Get stuck', 'Recover', 'Prove', 'Continue'];
const feelings = ['Neutral', 'Confident', 'Hesitant', 'Focused', 'Anxious', 'Relieved', 'Sure', 'Proud'];
const heights = [90, 50, 112, 72, 168, 84, 58, 22];
const answers = ['One main action', 'Short lesson, clear end', 'Offer on the same page', 'First command shown', 'Plain explanation beside the terminal', 'One hint at a time', 'Name the failed check', 'Show what changed'];
const point = (i: number) => 100 + i * 200;
const curve = heights.map((y, i) => (i ? `C${point(i) - 100} ${heights[i - 1]} ${point(i) - 100} ${y} ${point(i)} ${y}` : `M${point(0)} ${y}`)).join('');
const journey = `<div class="journey" tabindex="0" role="group" aria-label="The learner’s evening, stage by stage"><ol>${list(stages, (stage) => `<li><b>${stage}</b></li>`)}</ol><svg viewBox="0 0 1600 200" role="img" aria-label="Confidence falls at “cross over”, is lowest at “get stuck” and highest at “continue”."><path d="${curve}" />${heights
  .map((y, i) => `<circle cx="${point(i)}" cy="${y}" r="9" class="${i === 4 ? 'low' : i === 7 ? 'high' : ''}" />`)
  .join('')}</svg><ol>${list(feelings, (feeling, i) => `<li><b>${feeling}</b><span>${answers[i]}</span></li>`)}</ol></div>`;

const score = `<figure class="score"><div>${[
  ['50', 'Correct result', 'Share of checks passed'],
  ['25', 'Independence', 'Less for each hint opened'],
  ['15', 'Diagnosis', 'Looked at the evidence before fixing'],
  ['10', 'Pace', 'Within the suggested time'],
]
  .map(([points, name, rule]) => `<p style="flex-grow:${points}"><strong>${points}</strong><b>${name}</b><span>${rule}</span></p>`)
  .join('')}</div><figcaption>Errors, failed checks, resets and questions cost nothing.</figcaption></figure>`;

const engine = `<div class="engine"><div class="node"><b>A typed line</b><span>or a tapped part, or a hint’s command</span></div>${arrow}<div class="node core"><b>One simulated cluster</b><span>Files, pods, services and a clock. Nothing on screen is a canned reply</span></div>${arrow}<ul>${[
  ['Terminal', 'Realistic output', ''],
  ['Checklist', 'The same checks Validate runs', 'proven'],
  ['Phase', 'Look around, find, fix, prove', ''],
  ['Assistant', 'The fault, and hints for it', 'ai'],
  ['Skill map', 'Changes when it’s solved', 'proven'],
]
  .map(([name, note, kind]) => `<li class="node ${kind}"><b>${name}</b><span>${note}</span></li>`)
  .join('')}</ul></div>`;

const colours = `<ul class="meanings">${[
  ['accent', 'Cyan', 'Your action', 'The next step, selection, focus'],
  ['ai', 'Violet', 'The assistant', 'And nothing else'],
  ['success', 'Mint', 'Proven', 'Passed checks, proven ideas'],
  ['warning', 'Amber', 'A gap or a fault', 'Learned but not proven, or broken'],
]
  .map(([token, name, job, use]) => `<li style="--c:var(--color-${token})"><b>${name}</b><strong>${job}</strong><span>${use}</span></li>`)
  .join('')}</ul>`;

const parts: Record<string, string> = { logo, loop, sitemap, flow, journey, score, engine, colours };

export const presentationParts = (): Plugin => ({
  name: 'presentation-parts',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html.replace(/<!-- part: (\w+) -->/g, (_, name: string) => {
        const part = parts[name];
        if (!part) throw new Error(`There is no presentation part called “${name}”.`);
        return part;
      }),
  },
});
