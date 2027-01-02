import type { SystemView } from '@/services/systemView';
import type { AssistantMessage } from './assistant';
import type { ChallengeSession, HintUse } from './challenge';
import type { Learner, PersonaId, SkillId } from './learning';

export interface ScoreBreakdown {
  correctness: number;
  independence: number;
  diagnosis: number;
  pace: number;
  total: number;
}

export interface ScorePart {
  id: keyof Omit<ScoreBreakdown, 'total'>;
  name: string;
  points: number;
  of: number;
  /** Why it came out like this. */
  why: string;
}

/** The record of one finished or abandoned challenge. Immutable once written. */
export interface Attempt {
  id: string;
  challengeId: string;
  outcome: 'completed' | 'abandoned';
  finishedAt: string;
  elapsedSeconds: number;
  commandsRun: number;
  validationAttempts: number;
  errorsSeen: string[];
  hintsUsed: HintUse[];
  completedTaskIds: string[];
  /** Built-in faults whose evidence was looked at before fixing them. Absent from demo history. */
  diagnosed?: string[];
  score: ScoreBreakdown;
  /** The system as the learner left it. Absent from demo history. */
  system?: SystemView;
}

/**
 * Everything the product knows about a learner's activity is an event in this list.
 * Dashboard, assessment and analytics are all calculated from it, which is why they agree.
 */
export type ActivityEvent =
  | { kind: 'lesson-completed'; at: string; lessonId: string; minutes: number }
  | { kind: 'challenge-finished'; at: string; attempt: Attempt }
  | { kind: 'lab-used'; at: string; labId: string; minutes: number };

/** The localStorage document. Bump `version` with a migration whenever the shape changes. */
export interface PersistedState {
  version: 2;
  signedInAs: PersonaId | null;
  learners: Partial<Record<PersonaId, LearnerState>>;
}

export interface LearnerState {
  learner: Learner;
  /** Skill level before any event, 0-100. The current level is calculated by replaying the events. */
  baseline: Record<SkillId, number>;
  events: ActivityEvent[];
  activeSession: ChallengeSession | null;
  /** One conversation, shared by the assistant's page and the playground. Finished messages only. */
  conversation: AssistantMessage[];
  preferences: Preferences;
}

export interface Preferences {
  terminalFontSize: 'small' | 'medium' | 'large';
  proactiveHints: boolean;
  reduceMotion: boolean;
  sidebarCollapsed: boolean;
}

export type RecommendationFactor = 'knowledge-gap' | 'retry' | 'path' | 'level-fit';

export interface Recommendation {
  challengeId: string;
  /** 0 to 100: the sum of the points in `factors`. */
  score: number;
  /** Everything that was weighed, in a fixed order. Empty when there was nothing to rank, only scores to beat. */
  factors: { factor: RecommendationFactor; points: number; of: number }[];
  /** The factors that actually drove the ranking, strongest first, in plain language. */
  reasons: { factor: RecommendationFactor; text: string }[];
}
