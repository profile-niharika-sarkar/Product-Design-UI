import type { ErrorGuide, Hint, HintLevel } from './challenge';

/**
 * The boundary for AI. The prototype ships a mock that implements this interface.
 * A live version calls our own backend, which holds the API key; nothing else in the app changes.
 */
export interface AssistantProvider {
  /** Yields the reply in pieces, as Markdown. Throws if it can't be reached. */
  respond(request: AssistantRequest, signal: AbortSignal): AsyncIterable<string>;
}

/** What the learner asked for. Hints aren't here: they are written content, and work without AI. */
export type AssistantIntent =
  | { kind: 'explain-concept'; conceptId: string }
  | { kind: 'explain-command'; command: string }
  | { kind: 'analyse-error' }
  | { kind: 'next-step' }
  | { kind: 'question'; text: string };

export interface AssistantRequest {
  intent: AssistantIntent;
  /** The conversation so far, ending with the question being answered. */
  messages: AssistantMessage[];
  /** Absent when no challenge or lab is open. */
  context?: AssistantContext;
}

/**
 * What the assistant may know about the work in progress. Hints that haven't been opened are left
 * out, so that no model, however persuaded, can give them away.
 */
export interface AssistantContext {
  title: string;
  scenario?: string;
  incompleteTasks: { label: string; verifyWith: string }[];
  recentCommands: { command: string; output: string; failed: boolean }[];
  fault?: Pick<ErrorGuide, 'id' | 'title' | 'message' | 'whyItHappened' | 'possibleCauses'> & {
    /** The latest line of output that showed it. */
    seen?: { command: string; line: string };
  };
  openedHints: Hint[];
  /** That there is another hint, and what it costs, but not what it says. */
  nextHint?: NextHint;
}

export interface NextHint {
  level: HintLevel;
  /** Points. 0 in a lab, which has no score. */
  cost: number;
  /** Something should be tried first, though it can still be opened. */
  locked: boolean;
}

export interface AssistantMessage {
  id: string;
  role: 'learner' | 'assistant';
  /** Markdown for the assistant; plain text, with `backticks` for code, for the learner. */
  text: string;
  status: 'streaming' | 'complete' | 'stopped';
  /** On the learner's messages: what was asked, for follow-up questions and Try again. */
  intent?: AssistantIntent;
}
