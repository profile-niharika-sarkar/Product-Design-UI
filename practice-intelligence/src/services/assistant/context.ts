import type { AssistantContext, ChallengeSession, Criterion, Scenario } from '@/types';
import { deepestHint, nextHint } from '../hints';
import { currentFault, isOpen, metCriteria } from '../playground';

const commandsShared = 5;
const linesShared = 30;

interface Work {
  title: string;
  session: ChallengeSession;
  scenario: Scenario;
  /** Absent in a lab. */
  challenge?: { scenario: string; criteria: Criterion[] };
}

/** What the assistant is told about the work in progress. */
export function buildContext({ title, session, scenario, challenge }: Work): AssistantContext {
  const met = isOpen(session) ? metCriteria(session, scenario) : new Set<string>();
  const guide = isOpen(session) ? currentFault(session, scenario) : undefined;
  const entries = session.history.map(({ command, output, exitCode }) => ({ command, lines: output.map((line) => line.text), failed: exitCode !== 0 }));
  const seen =
    guide &&
    entries
      .flatMap(({ command, lines }) => lines.map((line) => ({ command, line: line.trim().replace(/ {2,}/g, '  ') })))
      .findLast(({ line }) => guide.signs.test(line));

  return {
    title,
    scenario: challenge?.scenario,
    incompleteTasks: (challenge?.criteria ?? []).filter(({ id }) => !met.has(id)).map(({ label, verifyWith }) => ({ label, verifyWith })),
    recentCommands: entries.slice(-commandsShared).map(({ command, lines, failed }) => ({ command, output: lines.slice(-linesShared).join('\n'), failed })),
    fault: guide && {
      id: guide.id,
      title: guide.title,
      message: guide.message,
      whyItHappened: guide.whyItHappened,
      possibleCauses: guide.possibleCauses,
      seen,
    },
    openedHints: guide ? guide.hints.slice(0, deepestHint(session.hintsUsed, guide.id)) : [],
    nextHint: guide && nextHint(session, guide.id, challenge !== undefined),
  };
}
