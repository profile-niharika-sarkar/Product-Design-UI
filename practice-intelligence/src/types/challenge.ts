import type { Level, SkillId } from './learning';
import type { CommandResult, Environment, Evidence } from './simulator';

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
  /** What a failed check means, without saying how to fix it. Playable challenges have one for each. */
  ifNot?: string;
}

/** The behaviour half, for playable challenges and labs. */
export interface Scenario {
  id: string;
  createEnvironment: () => Environment;
  /** Keyed by criterion id. Checks look at the state of the environment, never at what was typed. */
  checks: Record<string, (environment: Environment) => boolean>;
  errors: ErrorGuide[];
  /** Ids of the faults built into the challenge, as opposed to ones a learner can cause. Diagnosis is scored on these. */
  planted: string[];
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
  /** Whether the fault exists and can be noticed right now. */
  isActive: (environment: Environment) => boolean;
  /** Output that shows the fault to the learner. */
  signs: RegExp;
  /** What counts as looking into this fault before changing something. */
  evidence: Evidence[];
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
  /** What was looked at while each fault was present, as `errorId:evidence`. */
  evidence: string[];
  /** In the order they were first noticed. */
  errorsSeen: string[];
  hintsUsed: HintUse[];
  /** Validation runs, including unsuccessful ones. */
  validationAttempts: number;
  /** What the last validation found, to recognise one where nothing has changed. */
  lastValidation?: { commands: number; met: string[] };
  resets: number;
  /** Commands run when an offered hint was declined, so that it isn't offered again straight away. */
  hintDeclinedAt?: number;
  /** How many entries `clear` has hidden. They still count as commands run. */
  cleared?: number;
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
