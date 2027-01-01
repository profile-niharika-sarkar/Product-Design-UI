import type { ChallengeSession, ErrorGuide, HintLevel, HintUse, HistoryEntry, NextHint } from '@/types';
import { hintCost, hintPoints, scoring } from './scoring';

/** Commands that are no attempt at anything. */
const idle = /^\s*(clear|help|history|pwd|whoami)?\s*$/;
const isTry = ({ command, exitCode }: HistoryEntry) => exitCode !== 127 && !idle.test(command);

/** The deepest hint opened for a fault. */
export const deepestHint = (uses: HintUse[], errorId: string) =>
  uses.reduce<0 | HintLevel>((deepest, use) => (use.errorId === errorId && use.level > deepest ? use.level : deepest), 0);

/**
 * The hint to offer next, or undefined once all three are open. From the second on it counts as
 * locked until something has been tried since the last one. Locked slows down, it never forbids.
 */
export function nextHint(session: ChallengeSession, errorId: string, scored = true): NextHint | undefined {
  const deepest = deepestHint(session.hintsUsed, errorId);
  if (deepest === 3) return undefined;
  const level = (deepest + 1) as HintLevel;
  const last = session.hintsUsed.find((use) => use.errorId === errorId && use.level === deepest);
  return { level, cost: scored ? hintPoints[level] : 0, locked: last !== undefined && !session.history.slice(last.atCommandCount).some(isTry) };
}

/** Opens the next hint for a fault. Hints are always opened in order. */
export function openNextHint<T extends ChallengeSession>(session: T, errorId: string): T {
  const next = nextHint(session, errorId);
  if (!next) return session;
  return { ...session, hintsUsed: [...session.hintsUsed, { errorId, level: next.level, atCommandCount: session.history.length }] };
}

/** Points the hints have cost so far, out of those for independence. */
export function pointsSpent(uses: HintUse[]) {
  const faults = [...new Set(uses.map((use) => use.errorId))];
  return Math.min(
    faults.reduce((sum, id) => sum + hintCost(deepestHint(uses, id)), 0),
    scoring.independence,
  );
}

/**
 * Whether the learner seems stuck on a fault: two failed commands, or the same problem on screen
 * three times, since they were last helped. Typing mistakes don't count.
 */
export function seemsStuck(session: ChallengeSession, guide: ErrorGuide) {
  const next = nextHint(session, guide.id);
  if (!next || next.locked) return false;
  const since = Math.max(session.hintDeclinedAt ?? 0, ...session.hintsUsed.map((use) => use.atCommandCount));
  const recent = session.history.slice(since);
  const failed = recent.filter(({ exitCode }) => exitCode !== 0 && exitCode !== 127);
  const shown = recent.filter(({ output }) => guide.signs.test(output.map((line) => line.text).join('\n')));
  return failed.length >= 2 || shown.length >= 3;
}
