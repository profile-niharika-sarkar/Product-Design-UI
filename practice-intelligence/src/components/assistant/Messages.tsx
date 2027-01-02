import { RotateCw } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Button, RichText } from '@/components/ui';
import { useConversation } from '@/hooks/useConversation';
import { asksForHint } from '@/services/assistant/answers';
import type { AssistantContext } from '@/types';
import { AssistantMark } from './AssistantMark';
import { MessageText } from './MessageText';

interface MessagesProps {
  context?: AssistantContext;
  onUse?: (command: string) => void;
  /** Shown under the reply to a request for the answer. */
  hintAction?: ReactNode;
  /** Begin at the latest question instead of at the top. */
  startAtLatest?: boolean;
}

/**
 * The conversation. A new question moves to the top of the view and the reply is written below it,
 * so the text stays still while it is being read.
 */
export function Messages({ context, onUse, hintAction, startAtLatest = false }: MessagesProps) {
  const { messages, reply, unanswered, retry } = useConversation();
  const question = useRef<HTMLDivElement>(null);
  // A reply already on its way is the first one here, or was asked for on another page.
  const following = useRef(reply !== null);
  const lastQuestion = messages.findLast((message) => message.role === 'learner');
  const seen = useRef(lastQuestion?.id);

  useEffect(() => {
    if (!startAtLatest) return;
    // After the page has settled at its top, as it does on every navigation.
    const frame = requestAnimationFrame(() => question.current?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [startAtLatest]);

  useEffect(() => {
    if (lastQuestion?.id !== seen.current) {
      seen.current = lastQuestion?.id;
      following.current = lastQuestion !== undefined;
    }
    if (following.current) question.current?.scrollIntoView({ block: 'start' });
    if (reply === null) following.current = false;
  }, [lastQuestion, reply]);

  // Whoever scrolls while a reply arrives wants to read something else.
  useEffect(() => {
    const release = () => {
      following.current = false;
    };
    window.addEventListener('wheel', release, { passive: true });
    window.addEventListener('touchmove', release, { passive: true });
    return () => {
      window.removeEventListener('wheel', release);
      window.removeEventListener('touchmove', release);
    };
  }, []);

  const offersHint = reply === null && messages.at(-1)?.role === 'assistant' && lastQuestion?.intent?.kind === 'question' && asksForHint(lastQuestion.intent.text);

  return (
    <div role="log" aria-label="Conversation" aria-busy={reply !== null} className="grid grid-cols-1 gap-4">
      {messages.map(({ id, role, text, status }) =>
        role === 'learner' ? (
          <div key={id} ref={id === lastQuestion?.id ? question : undefined} className="say ml-8 scroll-mt-4 justify-self-end rounded-md bg-raised px-3 py-2 [overflow-wrap:anywhere]">
            <span className="sr-only">You asked: </span>
            <RichText>{text}</RichText>
          </div>
        ) : (
          <div key={id} className="max-w-[68ch] border-l-2 border-ai/60 pl-4">
            <span className="sr-only">Assistant: </span>
            <MessageText text={text} onUse={onUse} />
            {status === 'stopped' && <p className="mt-2 text-caption text-muted">You stopped this reply.</p>}
          </div>
        ),
      )}
      {reply === '' && (
        <p className="flex items-center gap-3 text-muted">
          <AssistantMark size={32} thinking />
          <span>Writing a reply</span>
          <span aria-hidden className="-ml-1.5 flex gap-1">
            {[0, 0.15, 0.3].map((delay) => (
              <span key={delay} className="dot size-1.5 rounded-full bg-ai-text" style={{ '--delay': `${delay}s` }} />
            ))}
          </span>
        </p>
      )}
      {reply && (
        <div className="max-w-[68ch] border-l-2 border-ai/60 pl-4">
          <MessageText text={reply} streaming onUse={onUse} />
        </div>
      )}
      {unanswered && (
        <div className="grid justify-items-start gap-3">
          <p className="text-muted">
            {unanswered === 'failed' ? 'The reply didn’t arrive. Check your connection and try again. Written hints still work.' : 'This question has no reply yet.'}
          </p>
          <Button size="sm" icon={RotateCw} onClick={() => retry(context)}>
            Try again
          </Button>
        </div>
      )}
      {offersHint && hintAction}
    </div>
  );
}
