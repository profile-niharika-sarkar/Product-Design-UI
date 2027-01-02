import { ArrowUp, Square } from 'lucide-react';
import { useId, useState } from 'react';
import { IconButton } from '@/components/ui';
import { useConversation } from '@/hooks/useConversation';
import { suggestions } from '@/services/assistant/answers';
import type { AssistantContext } from '@/types';

/** The question field, with one-tap questions about the work in progress. */
export function Composer({ context }: { context?: AssistantContext }) {
  const id = useId();
  const { messages, reply, ask, stop } = useConversation();
  const [draft, setDraft] = useState('');
  const busy = reply !== null;
  const asked = messages.findLast((message) => message.role === 'learner')?.intent;

  const send = () => {
    const text = draft.trim();
    if (!text || busy) return;
    ask(text, { kind: 'question', text }, context);
    setDraft('');
  };

  return (
    <div className="grid grid-cols-1 gap-3">
      {!busy && context && (
        <div role="group" aria-label="Suggested questions" className="-mx-1 flex gap-2 overflow-x-auto p-1">
          {suggestions(context, asked).map(({ label, text, intent }) => (
            <button
              key={label}
              type="button"
              onClick={() => ask(text, intent, context)}
              className="tap-target shrink-0 rounded-md border border-control px-3 py-1.5 font-medium transition-colors hover:border-muted hover:bg-raised"
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="flex items-end gap-1 rounded-md border border-control bg-canvas p-1 focus-within:border-ai-text"
      >
        <label htmlFor={id} className="sr-only">
          Ask a question
        </label>
        <textarea
          id={id}
          rows={1}
          maxLength={500}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Not while an input method is still composing a word.
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            send();
          }}
          placeholder="Ask a question"
          className="field-sizing-content max-h-32 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 outline-none placeholder:text-muted pointer-coarse:text-[16px]"
        />
        {busy ? (
          <IconButton key="stop" icon={Square} label="Stop" onClick={stop} />
        ) : (
          <IconButton key="send" type="submit" icon={ArrowUp} label="Send" aria-disabled={!draft.trim()} className={draft.trim() ? 'bg-ai text-accent-ink enabled-hover:bg-ai-text enabled-hover:text-accent-ink' : undefined} />
        )}
      </form>
      <p className="text-caption text-muted">Prepared answers, not a live AI model.</p>
    </div>
  );
}
