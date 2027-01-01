import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { assistant } from '@/services/assistant';
import type { AssistantContext, AssistantIntent, AssistantMessage } from '@/types';
import { useLearner, useStore } from './useStore';

interface Conversation {
  messages: AssistantMessage[];
  /** The reply being written, or null when nothing is. Empty until the first words arrive. */
  reply: string | null;
  /** The last question has no reply: it failed, was stopped early, or the page was closed. */
  unanswered: 'failed' | 'stopped' | null;
  ask: (text: string, intent: AssistantIntent, context?: AssistantContext) => void;
  retry: (context?: AssistantContext) => void;
  stop: () => void;
  clear: () => void;
}

const ConversationContext = createContext<Conversation | null>(null);

const leaving = 'leaving';

/** Sits above the pages, so a reply keeps arriving while moving between the playground and the assistant. */
export function ConversationProvider({ children }: { children: ReactNode }) {
  const { conversation: messages } = useLearner();
  const { dispatch } = useStore();
  const [reply, setReply] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const running = useRef<AbortController | null>(null);

  useEffect(() => () => running.current?.abort(leaving), []);

  const respond = async (intent: AssistantIntent, conversation: AssistantMessage[], context?: AssistantContext) => {
    const controller = new AbortController();
    running.current = controller;
    setFailed(false);
    setReply('');
    let text = '';
    const finish = (status: 'complete' | 'stopped') =>
      text.trim() && dispatch({ type: 'add-message', message: { id: crypto.randomUUID(), role: 'assistant', text: text.trim(), status } });
    try {
      for await (const piece of assistant.respond({ intent, messages: conversation, context }, controller.signal)) {
        controller.signal.throwIfAborted();
        text += piece;
        setReply(text);
      }
      finish('complete');
    } catch {
      if (controller.signal.reason === leaving) return;
      if (controller.signal.aborted) finish('stopped');
      else setFailed(true);
    }
    running.current = null;
    setReply(null);
  };

  const ask: Conversation['ask'] = (text, intent, context) => {
    if (running.current) return;
    const message: AssistantMessage = { id: crypto.randomUUID(), role: 'learner', text, status: 'complete', intent };
    dispatch({ type: 'add-message', message });
    void respond(intent, [...messages, message], context);
  };

  const value: Conversation = {
    messages,
    reply,
    unanswered: reply === null && messages.at(-1)?.role === 'learner' ? (failed ? 'failed' : 'stopped') : null,
    ask,
    retry: (context) => {
      const last = messages.at(-1);
      if (!running.current && last?.intent) void respond(last.intent, messages, context);
    },
    stop: () => running.current?.abort(),
    clear: () => {
      running.current?.abort(leaving);
      running.current = null;
      setReply(null);
      setFailed(false);
      dispatch({ type: 'clear-conversation' });
    },
  };

  return <ConversationContext value={value}>{children}</ConversationContext>;
}

export function useConversation() {
  const conversation = use(ConversationContext);
  if (!conversation) throw new Error('useConversation must be used inside ConversationProvider');
  return conversation;
}
