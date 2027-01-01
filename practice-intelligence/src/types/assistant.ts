import type { HintLevel } from './challenge';

/**
 * The boundary for AI. Phase 6 ships a mock that implements this interface.
 * A live version calls our own backend, which holds the API key; nothing else in the app changes.
 */
export interface AssistantProvider {
  respond(request: AssistantRequest, signal: AbortSignal): AsyncIterable<string>;
}

export type AssistantIntent =
  | { kind: 'explain-concept'; conceptId: string }
  | { kind: 'explain-command'; command: string }
  | { kind: 'analyse-error'; errorId: string }
  | { kind: 'hint'; errorId: string; level: HintLevel }
  | { kind: 'question'; text: string };

export interface AssistantRequest {
  intent: AssistantIntent;
  messages: AssistantMessage[];
  /** Absent on the standalone AI Assistant page when no challenge is in progress. */
  context?: AssistantContext;
}

/** What the assistant may know. The solution is left out until level 3 is unlocked. */
export interface AssistantContext {
  challengeId: string;
  scenario: string;
  incompleteTasks: string[];
  recentCommands: { command: string; output: string }[];
  activeErrorId?: string;
  highestHintUnlocked: 0 | HintLevel;
}

export interface AssistantMessage {
  id: string;
  role: 'learner' | 'assistant';
  text: string;
  status: 'streaming' | 'complete' | 'failed';
}
