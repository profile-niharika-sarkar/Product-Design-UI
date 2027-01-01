import { describe, expect, it } from 'vitest';
import { briefings } from '@/data/briefings';
import { challenges, findChallenge } from '@/data/challenges';
import { startingState } from '@/data/personas';
import { findScenario, scenarios } from '@/data/scenarios';
import { skills } from '@/data/skills';
import type { LearnerState } from '@/types';
import { bandFor, challengesFor, conceptProgress, knowledgeGaps, levelHistory } from './assessment';
import { openNextHint } from './hints';
import { metCriteria, openSession, passTime, runLine, validate, type OpenSession } from './playground';
import { attemptsIn } from './progress';
import { buildAttempt, explainScore } from './results';
import { paceScore, scoring } from './scoring';
import { completeSession, createSession, resultPath, startSession } from './sessions';
import { levelSteps, skillLevels } from './skills';
import { recommend } from './recommendations';

const at = '2027-03-10T09:00:00.000Z';
const now = new Date(at);
const maya = startingState('beginner', now);
const release = findScenario('release-never-live')!;
const crash = findScenario('crash-loop')!;

const open = (id: string) => openSession(createSession(id, at), findScenario(id)!);
const type = (session: OpenSession, ...lines: string[]) =>
  lines.reduce((current, line) => runLine(current, findScenario(session.challengeId)!, line).session, session);
const finish = (session: OpenSession) => buildAttempt(session, findScenario(session.challengeId)!, findChallenge(session.challengeId)!, at);

const fixCrash = (session: OpenSession) => passTime(type(session, "sed -i 's/QUEUE_URI/QUEUE_URL/' worker.yaml", 'kubectl apply -f worker.yaml'), 30);
const fixRelease = (session: OpenSession) =>
  passTime(type(session, "sed -i 's/alpnie/alpine/' deployment.yaml", "sed -i 's/app: web$/app: web-frontend/' service.yaml", 'kubectl apply -f .'), 30);

/** Maya's state after finishing one more challenge. */
const after = (session: OpenSession): LearnerState => completeSession({ ...maya, activeSession: session }, finish(session));

describe('validation', () => {
  it('has an explanation for every check of every playable challenge', () => {
    for (const { id } of scenarios) for (const criterion of briefings[id]!.criteria) expect(criterion.ifNot, `${id} ${criterion.id}`).toBeTruthy();
  });

  it('explains without giving the answer away', () => {
    expect(JSON.stringify(briefings['release-never-live']!.criteria)).not.toMatch(/alpnie|alpine|selector|app: web"/);
    expect(JSON.stringify(briefings['crash-loop']!.criteria)).not.toMatch(/QUEUE/);
  });

  it('is counted, and notices when nothing has changed', () => {
    const first = validate(open('crash-loop'), crash);
    expect(first).toMatchObject({ unchanged: false, session: { validationAttempts: 1 } });
    const second = validate(first.session, crash);
    expect(second).toMatchObject({ unchanged: true, session: { validationAttempts: 2 } });
    expect(validate(type(second.session, 'kubectl get pods'), crash).unchanged).toBe(false);
  });

  it('notices a result that changed with time alone', () => {
    const fixed = type(open('crash-loop'), "sed -i 's/QUEUE_URI/QUEUE_URL/' worker.yaml", 'kubectl apply -f worker.yaml');
    const early = validate(fixed, crash);
    const later = validate(passTime(early.session, 30), crash);
    expect(later.met.size).toBeGreaterThan(early.met.size);
    expect(later.unchanged).toBe(false);
  });
});

describe('scoring a challenge', () => {
  it('gives full marks for an unaided, diagnosed, quick fix', () => {
    const attempt = finish(fixCrash(type(open('crash-loop'), 'kubectl apply -f worker.yaml', 'kubectl logs deploy/orders-worker')));
    expect(attempt.score).toEqual({ correctness: 50, independence: 25, diagnosis: 15, pace: 10, total: 100 });
  });

  it('asks for evidence of each fault before its fix', () => {
    const blind = finish(fixRelease(open('release-never-live')));
    expect([...metCriteria(fixRelease(open('release-never-live')), release)]).toHaveLength(4);
    expect(blind.score).toMatchObject({ diagnosis: 0, total: 85 });
    const one = finish(fixRelease(type(passTime(type(open('release-never-live'), 'kubectl apply -f .'), 10), 'kubectl describe pods')));
    expect(one.diagnosed).toEqual(['image-tag']);
    expect(one.score.diagnosis).toBe(8);
  });

  it('charges for hints and nothing else', () => {
    const base = type(open('crash-loop'), 'kubectl logs deploy/orders-worker');
    const messy = validate(validate(type(base, 'nonsense', 'kubectl get nothing'), crash).session, crash).session;
    expect(finish(fixCrash(messy)).score.total).toBe(finish(fixCrash(base)).score.total);
    const hinted = [1, 2, 3].reduce((session) => openNextHint(session, 'missing-setting'), base);
    expect(finish(fixCrash(hinted)).score.independence).toBe(13);
  });

  it('gives the diagnosis points when nothing was broken', () => {
    const attempt = finish(passTime(type(open('scale-for-the-sale'), "sed -i 's/replicas: 2/replicas: 5/' checkout.yaml", 'kubectl apply -f checkout.yaml'), 30));
    expect(attempt.score.total).toBe(100);
  });

  it('lets pace fall from the target to three times the target', () => {
    expect([0, 20, 40, 60, 90].map((minutes) => paceScore(minutes * 60, 20))).toEqual([10, 10, 5, 0, 0]);
  });

  it('explains every part, and the parts add up, for real and demo attempts', () => {
    const real = finish(fixRelease(open('release-never-live')));
    for (const attempt of [real, ...attemptsIn(maya.events), ...attemptsIn(startingState('intermediate', now).events)]) {
      if (attempt.outcome !== 'completed') continue;
      const challenge = findChallenge(attempt.challengeId)!;
      expect(attempt.score.pace, attempt.id).toBe(paceScore(attempt.elapsedSeconds, challenge.targetMinutes));
      // A share of one, two or three faults.
      expect([0, 5, 8, 10, scoring.diagnosis], attempt.id).toContain(attempt.score.diagnosis);
      const parts = explainScore(attempt, challenge, findScenario(challenge.id)?.planted.length);
      expect(parts.reduce((sum, part) => sum + part.points, 0), attempt.id).toBe(attempt.score.total);
      for (const { points, of, why } of parts) {
        expect(points <= of && points >= 0, attempt.id).toBe(true);
        expect(why).toBeTruthy();
      }
    }
  });
});

describe('finishing', () => {
  const session = fixCrash(type(open('crash-loop'), 'kubectl logs deploy/orders-worker'));

  it('records one attempt, closes the session and raises the skill', () => {
    const state = after(session);
    expect(state.activeSession).toBeNull();
    expect(state.events).toHaveLength(maya.events.length + 1);
    expect(completeSession(state, finish(session))).toBe(state);
    expect(skillLevels(state.baseline, state.events).kubernetes).toBeGreaterThan(skillLevels(maya.baseline, maya.events).kubernetes);
  });

  it('ignores a result from a session that was replaced', () => {
    const other = startSession(maya, 'scale-for-the-sale', at);
    expect(completeSession(other, finish(session))).toBe(other);
  });

  it('recommends another challenge next, or the same one after a full solution', () => {
    expect(recommend(after(session), now).map((item) => item.challengeId)).not.toContain('crash-loop');
    const helped = [1, 2, 3].reduce((current) => openNextHint(current, 'missing-setting'), session);
    expect(recommend(after(helped), now).map((item) => item.challengeId)).toContain('crash-loop');
  });

  it('has an address that survives the characters in its id', () => {
    const attempt = finish(session);
    expect(decodeURIComponent(resultPath(attempt).split('/').at(-1)!)).toBe(attempt.id);
  });

  it('chains level steps without gaps', () => {
    const steps = levelSteps(maya.baseline, maya.events);
    steps.slice(1).forEach((step, index) => expect(step.before).toEqual(steps[index]!.after));
  });
});

describe('assessment', () => {
  const find = (id: string) => skills.flatMap((skill) => skill.concepts).find((concept) => concept.id === id)!;

  it('gives every skill at least one concept, and every concept a way forward', () => {
    for (const skill of skills) {
      expect(skill.concepts.length, skill.id).toBeGreaterThan(0);
      for (const concept of skill.concepts) {
        const { status, next } = conceptProgress(concept, maya.events);
        expect(status === 'shown' ? next === undefined : next !== undefined, concept.id).toBe(true);
      }
    }
    for (const challenge of challenges) expect(challenge.conceptIds.length, challenge.id).toBeGreaterThan(0);
  });

  it('tells proof, practice, reading and nothing apart', () => {
    const status = (id: string, state = maya) => conceptProgress(find(id), state.events).status;
    expect(status('container-process')).toBe('shown');
    expect(status('permissions')).toBe('practise');
    expect(status('cluster-dns')).toBe('practise');
    expect(status('deployments')).toBe('studied');
    expect(status('subnets')).toBe('new');
    expect(status('pod-status')).toBe('studied');
    expect(status('pod-status', after(fixCrash(open('crash-loop'))))).toBe('shown');
  });

  it('lists gaps that can be worked on here first, then attempted ones, and none that were shown', () => {
    const gaps = knowledgeGaps(maya, 20);
    const ready = gaps.map(({ next }) => next!.ready);
    expect(ready).toEqual(ready.toSorted((a, b) => Number(b) - Number(a)));
    const left = { ...maya, events: after(fixCrash([1, 2, 3].reduce((session) => openNextHint(session, 'missing-setting'), open('crash-loop')))).events };
    expect(knowledgeGaps(left)[0]).toMatchObject({ status: 'practise', concept: { id: 'pod-status' }, next: { ready: true } });
    expect(gaps.every(({ status }) => status !== 'shown')).toBe(true);
  });

  it('names a band for every level', () => {
    expect([0, 39.9, 40, 60, 80, 100].map((level) => bandFor(level).name)).toEqual(['Starting', 'Starting', 'Developing', 'Independent', 'Strong', 'Strong']);
  });

  it('shows the history behind a level and what could raise it', () => {
    expect(levelHistory(maya, 'docker').map(({ attempt }) => attempt.score.total)).toEqual([93, 82]);
    expect(levelHistory(maya, 'cloud')).toEqual([]);
    expect(challengesFor('kubernetes', maya.events).every((challenge) => challenge.playable)).toBe(true);
  });
});
