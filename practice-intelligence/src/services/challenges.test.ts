import { describe, expect, it } from 'vitest';
import { briefings } from '@/data/briefings';
import { challenges } from '@/data/challenges';
import { startingState } from '@/data/personas';
import type { LearnerState } from '@/types';
import { filterChallenges, noFilters } from './catalogue';
import { hintCost, scoring } from './scoring';
import { abandonSession, bestScore, challengeStatus, startSession } from './sessions';

const now = new Date(2027, 2, 10, 12);
const at = now.toISOString();
const maya = startingState('beginner', now);

const tried = (state: LearnerState): LearnerState => ({
  ...state,
  activeSession: { ...state.activeSession!, elapsedSeconds: 90, history: [{ command: 'kubectl get pods', output: [], exitCode: 0 }] },
});
const ids = (filters: Partial<typeof noFilters>, state = maya) => filterChallenges(state, { ...noFilters, ...filters }).map((item) => item.id);

describe('briefings', () => {
  it('exist for every challenge and nothing else, with unique criteria', () => {
    expect(Object.keys(briefings).sort()).toEqual(challenges.map((item) => item.id).sort());
    for (const { criteria, task, objectives } of Object.values(briefings)) {
      expect(new Set(criteria.map((item) => item.id)).size).toBe(criteria.length);
      expect(Math.min(criteria.length, task.length, objectives.length)).toBeGreaterThan(0);
    }
  });

  it('never give the answer away', () => {
    const text = JSON.stringify(briefings['release-never-live']);
    expect(text).not.toMatch(/alpnie|alpine|selector|typo|app: web/);
  });
});

describe('scoring rules', () => {
  it('add up to 100, and two fully hinted faults never cost more than independence is worth', () => {
    expect(Object.values(scoring).reduce((sum, points) => sum + points, 0)).toBe(100);
    expect([0, 1, 2, 3].map((level) => hintCost(level as 0 | 1 | 2 | 3))).toEqual([0, 2, 5, 12]);
    expect(2 * hintCost(3)).toBeLessThanOrEqual(scoring.independence);
  });
});

describe('sessions', () => {
  it('start, and resuming changes nothing', () => {
    const started = startSession(maya, 'crash-loop', at);
    expect(started.activeSession).toMatchObject({ challengeId: 'crash-loop', environment: null });
    expect(challengeStatus(started, 'crash-loop')).toBe('in-progress');
    expect(startSession(tried(started), 'crash-loop', 'later').activeSession!.history).toHaveLength(1);
  });

  it('refuse challenges that are preview only or unknown', () => {
    expect(startSession(maya, 'disk-full', at)).toBe(maya);
    expect(startSession(maya, 'nope', at)).toBe(maya);
  });

  it('record an attempt only when something was run', () => {
    const started = startSession(maya, 'crash-loop', at);
    const untouched = abandonSession(started, at);
    expect(untouched.events).toEqual(maya.events);
    expect(challengeStatus(untouched, 'crash-loop')).toBe('not-started');

    const left = abandonSession(tried(started), at);
    expect(left.activeSession).toBeNull();
    expect(left.events).toHaveLength(maya.events.length + 1);
    expect(challengeStatus(left, 'crash-loop')).toBe('unfinished');
    expect(bestScore(left.events, 'crash-loop')).toBeUndefined();
  });

  it('give up the open challenge when another is started', () => {
    const switched = startSession(tried(startSession(maya, 'crash-loop', at)), 'scale-for-the-sale', at);
    expect(switched.activeSession!.challengeId).toBe('scale-for-the-sale');
    expect(challengeStatus(switched, 'crash-loop')).toBe('unfinished');
  });

  it('keep the best score, not the latest', () => {
    expect(bestScore(maya.events, 'container-exits')).toBe(93);
  });
});

describe('catalogue filters', () => {
  it('combine', () => {
    expect(ids({})).toHaveLength(challenges.length);
    expect(ids({ playable: true })).toHaveLength(3);
    expect(ids({ skill: 'networking', level: 'intermediate' })).toEqual(['release-never-live', 'private-subnet']);
    expect(ids({ status: 'completed' })).toEqual(['first-pod-check', 'container-exits', 'disk-full', 'permission-denied']);
    expect(ids({ status: 'unfinished' })).toEqual(['dns-lookup']);
    expect(ids({ q: '  DISK uploads ' })).toEqual(['disk-full']);
    expect(ids({ q: 'zebra' })).toEqual([]);
  });
});
