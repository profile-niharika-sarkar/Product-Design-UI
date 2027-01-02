import type { ChallengeSession, ErrorGuide, Scenario } from '@/types';
import { advance, execute } from './simulator';

/** Entries beyond this keep their command but lose their output, so saved progress stays small. */
const keptOutputs = 200;

/** A session whose environment has been created. */
export type OpenSession = ChallengeSession & { environment: NonNullable<ChallengeSession['environment']> };

export const isOpen = (session: ChallengeSession): session is OpenSession => session.environment !== null;

export const openSession = (session: ChallengeSession, scenario: Scenario): OpenSession =>
  isOpen(session) ? session : { ...session, environment: scenario.createEnvironment() };

/** Runs a line and records what it revealed. Returns the file to edit if the line opened one. */
export function runLine(session: OpenSession, scenario: Scenario, line: string): { session: OpenSession; openEditor?: string } {
  const before = session.environment;
  const { environment, output, exitCode, openEditor, clear, evidence = [] } = execute(before, line, session.history.map((entry) => entry.command));
  const text = output.map((item) => item.text).join('\n');

  const noticed = scenario.errors.filter((guide) => guide.isActive(environment) && guide.signs.test(text)).map((guide) => guide.id);
  // Only looking while the fault is still there counts as diagnosis.
  const found = scenario.errors
    .filter((guide) => guide.isActive(before))
    .flatMap((guide) => guide.evidence.filter((item) => evidence.includes(item)).map((item) => `${guide.id}:${item}`));

  const history = [...session.history, { command: line, output, exitCode }];
  const old = history.length - keptOutputs - 1;
  if (old >= 0) history[old] = { ...history[old]!, output: [] };

  return {
    session: {
      ...session,
      environment,
      history,
      cleared: clear ? history.length : session.cleared,
      evidence: [...new Set([...session.evidence, ...found])],
      errorsSeen: [...new Set([...session.errorsSeen, ...noticed])],
    },
    openEditor,
  };
}

export const saveFile = (session: OpenSession, name: string, text: string): OpenSession => ({
  ...session,
  environment: { ...session.environment, files: { ...session.environment.files, [name]: text } },
});

/** Active time passing. The cluster ages with it. */
export const passTime = (session: OpenSession, seconds: number): OpenSession =>
  seconds <= 0 ? session : { ...session, elapsedSeconds: session.elapsedSeconds + seconds, environment: advance(session.environment, seconds) };

/** A fresh environment. What was already learned, and the clock, stay. */
export const resetEnvironment = (session: OpenSession, scenario: Scenario): OpenSession => ({
  ...session,
  environment: scenario.createEnvironment(),
  cleared: session.history.length,
  resets: session.resets + 1,
});

export const clearTerminal = (session: OpenSession): OpenSession => ({ ...session, cleared: session.history.length });

export const visibleEntries = (session: ChallengeSession) => session.history.slice(session.cleared ?? 0);

/** Ids of the criteria that are met right now. */
export const metCriteria = ({ environment }: OpenSession, scenario: Scenario) =>
  new Set(Object.entries(scenario.checks).flatMap(([id, check]) => (check(environment) ? [id] : [])));

/** Runs every check and remembers the result. Free, however often it is done. */
export function validate(session: OpenSession, scenario: Scenario) {
  const met = [...metCriteria(session, scenario)];
  const previous = session.lastValidation;
  const commands = session.history.length;
  return {
    session: { ...session, validationAttempts: session.validationAttempts + 1, lastValidation: { commands, met } },
    met: new Set(met),
    /** Nothing was run, and nothing came out differently, since the last time. */
    unchanged: previous !== undefined && previous.commands === commands && previous.met.join() === met.join(),
  };
}

/** The fault to help with: the latest one noticed that is still there. */
export const currentFault = (session: OpenSession, scenario: Scenario): ErrorGuide | undefined =>
  session.errorsSeen.toReversed().flatMap((id) => scenario.errors.find((guide) => guide.id === id) ?? []).find((guide) => guide.isActive(session.environment));

/** Faults that were noticed and are no longer there. */
export const pastFaults = (session: OpenSession, scenario: Scenario): ErrorGuide[] =>
  scenario.errors.filter((guide) => session.errorsSeen.includes(guide.id) && !guide.isActive(session.environment));
