import { describe, expect, it } from 'vitest';
import { conceptTopics, starterQuestions, statuses } from '@/data/assistantTopics';
import { briefings } from '@/data/briefings';
import { challenges, findChallenge } from '@/data/challenges';
import { findScenario, scenarios } from '@/data/scenarios';
import { sandbox } from '@/data/scenarios/sandbox';
import { skills } from '@/data/skills';
import type { AssistantContext, AssistantMessage } from '@/types';
import { currentFault, openSession, passTime, runLine, type OpenSession } from '../playground';
import { deepestHint, nextHint, openNextHint, pointsSpent, seemsStuck } from '../hints';
import { createSession } from '../sessions';
import { answer, asksForHint, suggestions } from './answers';
import { explainCommand } from './commands';
import { buildContext } from './context';

const id = 'release-never-live';
const scenario = findScenario(id)!;
const challenge = { scenario: findChallenge(id)!.scenario, criteria: briefings[id]!.criteria };
const at = '2027-03-10T12:00:00.000Z';

const play = (session: OpenSession, ...lines: string[]) => lines.reduce((current, line) => runLine(passTime(current, 5), scenario, line).session, session);
const start = () => openSession(createSession(id, at), scenario);
const broken = () => play(start(), 'kubectl apply -f deployment.yaml', 'kubectl get pods');
const contextOf = (session: OpenSession) => buildContext({ title: 'Release', session, scenario, challenge });
const ask = (text: string, context?: AssistantContext, messages: AssistantMessage[] = []) => answer({ intent: { kind: 'question', text }, messages, context });

describe('hints', () => {
  const guide = scenario.errors[0]!;

  it('opens in order, and locks the next one until something has been tried', () => {
    const first = openNextHint(broken(), guide.id);
    expect(nextHint(first, guide.id)).toEqual({ level: 2, cost: 3, locked: true });
    expect(nextHint(play(first, 'clear', 'kubectk get pods'), guide.id)?.locked).toBe(true);
    expect(nextHint(play(first, 'kubectl describe pods'), guide.id)).toEqual({ level: 2, cost: 3, locked: false });
  });

  it('can always be opened, even when locked, and stops at three', () => {
    const all = [1, 2, 3, 4].reduce((session) => openNextHint(session, guide.id), broken());
    expect(all.hintsUsed.map((use) => use.level)).toEqual([1, 2, 3]);
    expect(nextHint(all, guide.id)).toBeUndefined();
    expect(pointsSpent(all.hintsUsed)).toBe(12);
    expect(deepestHint(all.hintsUsed, 'service-selector')).toBe(0);
  });

  it('never costs more than independence is worth, and nothing in a lab', () => {
    const uses = ['a', 'b', 'c'].map((errorId) => ({ errorId, level: 3 as const, atCommandCount: 0 }));
    expect(pointsSpent(uses)).toBe(25);
    expect(nextHint(start(), 'x', false)?.cost).toBe(0);
  });

  it('is offered after repeated trouble, not after typing mistakes or a first look', () => {
    expect(seemsStuck(broken(), guide)).toBe(false);
    expect(seemsStuck(play(broken(), 'kubctl', 'kubctl', 'kubctl'), guide)).toBe(false);
    const stuck = play(broken(), 'kubectl get pod nope', 'kubectl get pod nope');
    expect(seemsStuck(stuck, guide)).toBe(true);
    expect(seemsStuck(play(broken(), 'kubectl get pods', 'kubectl get pods'), guide)).toBe(true);
    expect(seemsStuck({ ...stuck, hintDeclinedAt: stuck.history.length }, guide)).toBe(false);
    expect(seemsStuck(openNextHint(stuck, guide.id), guide)).toBe(false);
  });
});

describe('what the assistant is told', () => {
  it('leaves out every hint that has not been opened', () => {
    for (const each of [...scenarios, sandbox]) {
      for (const guide of each.errors) {
        const session = { ...openSession(createSession(each.id, at), each), errorsSeen: [guide.id] };
        const known = JSON.stringify(buildContext({ title: '', session, scenario: each }));
        for (const hint of guide.hints) expect(known).not.toContain(JSON.stringify(hint.body).slice(1, -1));
      }
    }
    const told = JSON.stringify(contextOf(openNextHint(broken(), 'image-tag')));
    const [first, second] = currentFault(broken(), scenario)!.hints;
    expect(told).toContain(first.body);
    expect(told).not.toContain(second.body);
  });

  it('quotes what the learner saw, and names what is left', () => {
    const context = contextOf(broken());
    expect(context.fault?.seen?.line).toMatch(/ErrImagePull|ImagePullBackOff/);
    expect(context.incompleteTasks).toHaveLength(3);
  });
});

describe('answers', () => {
  const fix = /1\.27-alpine`|alpnie.*should/;

  it.each(['give me the answer', 'What is the fix?', 'just tell me the solution', 'I’m stuck', 'can I have a hint?', 'fix it for me'])('answers “%s” with hints, not the fix', (text) => {
    const reply = ask(text, contextOf(broken()));
    expect(asksForHint(text)).toBe(true);
    expect(reply).toContain('costs 2 points');
    expect(reply).not.toMatch(fix);
  });

  it.each(['what is wrong?', 'why is this not working?', 'what does ErrImagePull mean?', 'What does this error mean', 'why won’t my pod start?'])('explains the fault in front of them for “%s”', (text) => {
    const reply = ask(text, contextOf(broken()));
    expect(reply).toContain('The image can’t be downloaded');
    expect(reply).not.toMatch(fix);
    expect(reply).not.toContain('kubectl describe');
  });

  it.each([
    ['What is a Deployment?', '**Deployments**'],
    ['what are pods', '**Pods**'],
    ['tell me about readiness probes', '**Health checks**'],
    ['What is a ReplicaSet?', 'A ReplicaSet keeps'],
    ['difference between a Service and a pod', 'one stable address'],
    ['liveness vs readiness', 'beyond saving'],
    ['How do I roll back a release?', 'rollout undo'],
    ['how can I see the logs of a pod?', '--previous'],
    ['how do I scale my app', '--replicas=5'],
    ['what does `kubectl describe` do?', 'Shows everything'],
    ['what does kubectl get pods -o wide do?', '`wide` adds columns'],
    ['what does apply do?', 'Makes the cluster match'],
    ['explain grep', 'Keeps only the lines'],
    ['what is CrashLoopBackOff?', 'starts, stops'],
    ['why does my pod keep restarting?', 'starts, stops'],
    ['what is exit code 137', 'memory limit'],
    ['my app is not working', 'outside in'],
    ['thanks!', 'Happy to help'],
  ])('answers “%s”', (text, expected) => {
    expect(ask(text)).toContain(expected);
  });

  it.each(['What’s the weather in Paris?', 'write me a poem', 'who won the match', 'asdf', '???', 'constructor', '`__proto__`'])('admits it can’t answer “%s”', (text) => {
    expect(ask(text)).toContain('I won’t guess');
  });

  it('answers every starter question', () => {
    for (const question of starterQuestions) expect(ask(question)).not.toContain('I won’t guess');
  });

  it('follows up on the concept before', () => {
    const message = (text: string): AssistantMessage => ({ id: text, role: 'learner', text, status: 'complete', intent: { kind: 'question', text } });
    expect(ask('give me an example', undefined, [message('What is a Service?'), message('give me an example')])).toContain('kubectl get endpoints');
  });

  it('suggests the next check, or a routine when nothing written fits', () => {
    expect(answer({ intent: { kind: 'next-step' }, messages: [], context: contextOf(start()) })).toContain('Start by looking');
    expect(answer({ intent: { kind: 'next-step' }, messages: [], context: contextOf(play(start(), 'ls')) })).toContain('Next on the checklist');
    expect(answer({ intent: { kind: 'next-step' }, messages: [], context: contextOf(play(start(), 'kubectl get pod nope')) })).toContain('written guide');
  });

  it('suggests questions about the last command, but not the one just asked', () => {
    const context = contextOf(broken());
    expect(suggestions(context, undefined).map(({ text }) => text)).toEqual(['What does this error mean?', 'Explain `kubectl get pods`']);
    expect(suggestions(context, { kind: 'analyse-error' })).toHaveLength(1);
  });
});

describe('explaining commands', () => {
  it('knows that an option depends on its command', () => {
    expect(explainCommand('kubectl logs -f web')).toContain('following');
    expect(explainCommand('kubectl apply -f web.yaml')).toContain('`-f web.yaml`: the file');
  });

  it('explains each part of a line', () => {
    const text = explainCommand("sed -i 's/a && b/c/' x.yaml && kubectl get pods | grep web");
    expect(text).toContain('changes the file itself');
    expect(text).toContain('only if this one worked');
    expect(text).toContain('Keeps only the lines');
  });

  it('copes with anything typed', () => {
    for (const line of ['', 'kubectl', 'kubectl constructor', 'toString -x', '| | |', 'kubectl get --', "'", 'kubectl any -n']) expect(typeof explainCommand(line)).toBe('string');
  });
});

it('covers every concept and challenge', () => {
  const concepts = skills.flatMap((skill) => skill.concepts.map((concept) => concept.id));
  expect(Object.keys(conceptTopics).toSorted()).toEqual(concepts.toSorted());
  for (const { conceptIds } of challenges) expect(conceptIds.every((concept) => concepts.includes(concept))).toBe(true);
  expect(statuses.length).toBeGreaterThan(0);
});
