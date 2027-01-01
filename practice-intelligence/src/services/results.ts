import type { Attempt, ChallengeSummary, Scenario, ScoreBreakdown } from '@/types';
import { duration, plural } from '@/utils/dates';
import { pointsSpent } from './hints';
import type { OpenSession } from './playground';
import { metCriteria } from './playground';
import { usedSolution } from './progress';
import { paceScore, scoring } from './scoring';
import { attemptId } from './sessions';

/** The built-in faults whose evidence was seen while they were still there. */
const diagnosedIn = ({ evidence }: OpenSession, { planted }: Scenario) => planted.filter((id) => evidence.some((item) => item.startsWith(`${id}:`)));

/** The finished record of a session whose checks have all passed. */
export function buildAttempt(session: OpenSession, scenario: Scenario, challenge: ChallengeSummary, finishedAt: string): Attempt {
  const met = metCriteria(session, scenario);
  const diagnosed = diagnosedIn(session, scenario);
  const parts = {
    correctness: Math.round((scoring.correctness * met.size) / Object.keys(scenario.checks).length),
    independence: scoring.independence - pointsSpent(session.hintsUsed),
    // With nothing broken there was nothing to diagnose, and nobody loses points for that.
    diagnosis: scenario.planted.length === 0 ? scoring.diagnosis : Math.round((scoring.diagnosis * diagnosed.length) / scenario.planted.length),
    pace: paceScore(session.elapsedSeconds, challenge.targetMinutes),
  };
  return {
    id: attemptId(session),
    challengeId: session.challengeId,
    outcome: 'completed',
    finishedAt,
    elapsedSeconds: session.elapsedSeconds,
    commandsRun: session.history.length,
    validationAttempts: session.validationAttempts,
    errorsSeen: session.errorsSeen,
    hintsUsed: session.hintsUsed,
    completedTaskIds: [...met],
    diagnosed,
    score: { ...parts, total: Object.values(parts).reduce((sum, points) => sum + points, 0) },
  };
}

export interface ScorePart {
  id: keyof Omit<ScoreBreakdown, 'total'>;
  name: string;
  points: number;
  of: number;
  /** Why it came out like this. */
  why: string;
}

/** Each part of a score with its reason, so that no point is lost without an explanation. */
export function explainScore(attempt: Attempt, challenge: ChallengeSummary, planted: number | undefined): ScorePart[] {
  const { score, hintsUsed, elapsedSeconds, diagnosed } = attempt;
  const time = duration(elapsedSeconds / 60);
  const hints = plural(hintsUsed.length, 'hint');
  const found = diagnosed?.length ?? 0;

  const diagnosis = () => {
    if (planted === 0) return 'Nothing was broken in this one, so these points are yours.';
    if (planted === undefined || diagnosed === undefined) return score.diagnosis === scoring.diagnosis ? 'You looked at the evidence before changing anything.' : 'Some changes came before the output that shows the cause.';
    if (found === planted) return planted === 1 ? 'You looked at the evidence before fixing the fault.' : `You looked at the evidence for ${planted === 2 ? 'both' : `all ${planted}`} faults before fixing them.`;
    const fixed =
      found > 0 ? `You looked at the evidence for ${found} of ${planted} faults before fixing them.` : `You fixed the ${planted === 1 ? 'fault' : 'faults'} without seeing the output that shows the cause.`;
    return `${fixed} Events, logs and endpoints show it while a fault is still there.`;
  };

  return [
    { id: 'correctness', name: 'Correct result', points: score.correctness, of: scoring.correctness, why: 'Every check passed.' },
    {
      id: 'independence',
      name: 'Independence',
      points: score.independence,
      of: scoring.independence,
      why: hintsUsed.length === 0 ? 'You solved it without hints.' : usedSolution(attempt) ? `You opened ${hints}, including a full solution.` : `You opened ${hints}.`,
    },
    { id: 'diagnosis', name: 'Diagnosis', points: score.diagnosis, of: scoring.diagnosis, why: diagnosis() },
    {
      id: 'pace',
      name: 'Pace',
      points: score.pace,
      of: scoring.pace,
why: `You took ${time}. The suggested time is ${challenge.targetMinutes} min.${score.pace < scoring.pace ? ' Points fall slowly after that.' : ''}`,
    },
  ];
}
