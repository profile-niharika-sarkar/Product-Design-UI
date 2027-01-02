import { findChallenge } from '@/data/challenges';
import type { ActivityEvent, Attempt, ChallengeSession, LearnerState } from '@/types';
import { attemptsIn } from './progress';

export const createSession = (challengeId: string, at: string): ChallengeSession => ({
  challengeId,
  startedAt: at,
  elapsedSeconds: 0,
  environment: null,
  history: [],
  evidence: [],
  errorsSeen: [],
  hintsUsed: [],
  validationAttempts: 0,
  resets: 0,
});

export const attemptId = ({ challengeId, startedAt }: ChallengeSession) => `${challengeId}-${startedAt}`;

/**
 * Ends the open session without completing it. It is recorded only if something was tried: opening
 * a challenge and leaving shouldn't count against anyone.
 */
export function abandonSession(state: LearnerState, at: string): LearnerState {
  const session = state.activeSession;
  if (!session) return state;
  const ended = { ...state, activeSession: null };
  if (session.history.length === 0) return ended;
  const attempt: Attempt = {
    id: attemptId(session),
    challengeId: session.challengeId,
    outcome: 'abandoned',
    finishedAt: at,
    elapsedSeconds: session.elapsedSeconds,
    commandsRun: session.history.length,
    validationAttempts: session.validationAttempts,
    errorsSeen: session.errorsSeen,
    hintsUsed: session.hintsUsed,
    completedTaskIds: [],
    score: { correctness: 0, independence: 0, diagnosis: 0, pace: 0, total: 0 },
  };
  const event: ActivityEvent = { kind: 'challenge-finished', at, attempt };
  return { ...ended, events: [...ended.events, event] };
}

/** Ends the open session with the result it earned. Ignored if that session has already ended. */
export function completeSession(state: LearnerState, attempt: Attempt): LearnerState {
  const session = state.activeSession;
  if (!session || attemptId(session) !== attempt.id) return state;
  return { ...state, activeSession: null, events: [...state.events, { kind: 'challenge-finished', at: attempt.finishedAt, attempt }] };
}

/** Starts a challenge, or returns the same state if it is already open or can't be played. */
export function startSession(state: LearnerState, challengeId: string, at: string): LearnerState {
  if (state.activeSession?.challengeId === challengeId || !findChallenge(challengeId)?.playable) return state;
  return { ...abandonSession(state, at), activeSession: createSession(challengeId, at) };
}

export type ChallengeStatus = 'in-progress' | 'completed' | 'unfinished' | 'not-started';

export function challengeStatus(state: Pick<LearnerState, 'events' | 'activeSession'>, challengeId: string): ChallengeStatus {
  if (state.activeSession?.challengeId === challengeId) return 'in-progress';
  const attempts = attemptsFor(state.events, challengeId);
  if (attempts.some((attempt) => attempt.outcome === 'completed')) return 'completed';
  return attempts.length > 0 ? 'unfinished' : 'not-started';
}

/** Newest first. */
export const attemptsFor = (events: ActivityEvent[], challengeId: string) =>
  attemptsIn(events)
    .filter((attempt) => attempt.challengeId === challengeId)
    .toReversed();

export function bestScore(events: ActivityEvent[], challengeId: string): number | undefined {
  const scores = attemptsFor(events, challengeId).flatMap((attempt) => (attempt.outcome === 'completed' ? [attempt.score.total] : []));
  return scores.length > 0 ? Math.max(...scores) : undefined;
}

/** Where the record of an attempt can be read. */
export const resultPath = ({ challengeId, id }: Pick<Attempt, 'challengeId' | 'id'>) => `/challenges/${challengeId}/result/${encodeURIComponent(id)}`;
