import type { Level, SkillId } from './learning';
import type { CommandResult, Environment } from './simulator';

/** What the catalogue, recommendations and dashboard need to know. */
export interface ChallengeSummary {
  id: string;
  title: string;
  /** The situation in one or two sentences, written like a real ticket. */
  scenario: string;
  difficulty: Level;
  targetMinutes: number;
  primarySkill: SkillId;
  /** Practised along the way. Earns half as much as the primary skill. */
  secondarySkills: SkillId[];
  conceptIds: string[];
  prerequisiteLessonIds: string[];
  /** Preview challenges have a briefing but can't be started in this prototype. */
  playable: boolean;
}

/** The written half of a challenge: what the learner reads before and during it. Every challenge has one. */
export interface Briefing {
  /** What to do, without saying how. `Backticks` mark things in the environment. */
  task: string[];
  objectives: string[];
  /** The checklist and the success criteria are one list, so they can never disagree. */
  criteria: Criterion[];
  expectedOutcome: string;
  /** What the terminal shows once it works. */
  expectedOutput: string;
}

export interface Criterion {
  id: string;
  label: string;
  /** A command with which the learner can confirm it themselves. */
  verifyWith: string;
}

/** The behaviour half, for playable challenges only. */
export interface Scenario {
  challengeId: string;
  createEnvironment: () => Environment;
  /** Keyed by criterion id. Checks look at the state of the environment, never at what was typed. */
  checks: Record<string, (environment: Environment, session: SessionFacts) => boolean>;
  errors: ErrorGuide[];
  /** Evidence that counts as diagnosing before fixing. */
  diagnosticEvidence: string[];
}

/** The parts of a live session a check may consult besides the environment. */
export interface SessionFacts {
  evidence: string[];
}

export type ErrorClass = 'image' | 'configuration' | 'networking' | 'syntax' | 'runtime';

export interface ErrorGuide {
  id: string;
  title: string;
  classification: ErrorClass;
  message: string;
  whyItHappened: string;
  possibleCauses: string[];
  /** Exactly three, in order: directional, technical, solution. */
  hints: [Hint, Hint, Hint];
  verification: string[];
  isResolved: (environment: Environment) => boolean;
}

export type HintLevel = 1 | 2 | 3;

export interface Hint {
  level: HintLevel;
  title: string;
  body: string;
  command?: string;
}

/** A challenge in progress. Persisted after each command so a refresh never loses work. */
export interface ChallengeSession {
  challengeId: string;
  startedAt: string;
  /** Active seconds. Stops counting while the tab is hidden. */
  elapsedSeconds: number;
  /** Null until the playground has prepared it. The clock starts then, not when Start is pressed. */
  environment: Environment | null;
  history: HistoryEntry[];
  evidence: string[];
  errorsSeen: string[];
  hintsUsed: HintUse[];
  /** Validation runs, including unsuccessful ones. */
  validationAttempts: number;
  resets: number;
}

export interface HistoryEntry {
  command: string;
  output: CommandResult['output'];
  exitCode: number;
}

export interface HintUse {
  errorId: string;
  level: HintLevel;
  /** Commands run when the hint was opened. Used to unlock the next level after a real try. */
  atCommandCount: number;
}
