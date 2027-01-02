import { memo, useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import type { HistoryEntry, OutputTone } from '@/types';
import { cx } from '@/utils/cx';

const tones: Record<OutputTone, string> = {
  default: 'text-ink',
  muted: 'text-muted',
  success: 'text-success-text',
  warning: 'text-warning-text',
  error: 'text-danger-text',
};

const Prompt = ({ cwd }: { cwd: string }) => (
  <span className="shrink-0 select-none">
    <span className="text-accent-text">learner@sandbox</span>
    <span className="text-muted">:{cwd}$</span>
  </span>
);

/** The window around a terminal. Always states that the environment is simulated. */
export function TerminalFrame({ actions, children }: { actions?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label="Terminal" className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-canvas">
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-line bg-sidebar pr-2 pl-4 cramped:h-auto cramped:min-h-12 cramped:gap-1 cramped:py-1 cramped:pl-3">
        <div className="flex min-w-0 items-baseline gap-3 cramped:gap-2">
          <h2 className="font-sans font-semibold cramped:sr-only">Terminal</h2>
          <span className="text-caption text-muted">Simulated environment</span>
        </div>
        <div className="flex items-center gap-1">{actions}</div>
      </header>
      {children}
    </section>
  );
}

/** One command and what it printed. */
function TerminalEntry({ entry, cwd, children }: { entry: HistoryEntry; cwd: string; children?: ReactNode }) {
  return (
    <div className={cx('mb-3 border-l-2 pl-3', children ? 'border-warning' : entry.exitCode !== 0 ? 'border-danger' : 'border-transparent')}>
      <p className="sticky left-0 [overflow-wrap:anywhere] whitespace-pre-wrap">
        <Prompt cwd={cwd} /> {entry.command}
      </p>
      {entry.output.map((line, index) => (
        <div key={index} className={cx('min-h-[1lh] w-max min-w-full whitespace-pre', tones[line.tone])}>
          {line.text}
        </div>
      ))}
      {children}
    </div>
  );
}

/** Attached to the entry that revealed a problem, so that the explanation starts where the error is. */
export interface TerminalNote {
  /** Position in `entries`. */
  index: number;
  text: string;
  action: string;
  onAction: () => void;
}

/**
 * Past commands and output. Tables keep their columns and scroll sideways, since wrapping would make
 * them unreadable. It takes focus so that scrolling also works from the keyboard.
 */
export const TerminalLog = memo(function TerminalLog({
  entries,
  cwd = '~',
  label = 'Terminal output',
  note,
}: {
  entries: HistoryEntry[];
  cwd?: string;
  label?: string;
  note?: TerminalNote;
}) {
  return (
    <div role="log" aria-label={label} tabIndex={entries.length > 0 ? 0 : undefined} className="overflow-x-auto rounded-sm">
      {entries.map((entry, index) => (
        <TerminalEntry key={index} entry={entry} cwd={cwd}>
          {note?.index === index && (
            <p className="sticky left-0 mt-2 flex w-fit items-center gap-3 rounded-sm bg-warning/12 py-1 pr-1 pl-3 font-sans text-body text-warning-text">
              {note.text}
              <button type="button" onClick={note.onAction} className="h-7 rounded-sm px-2 font-semibold underline underline-offset-4 hover:bg-warning/12">
                {note.action}
              </button>
            </p>
          )}
        </TerminalEntry>
      ))}
    </div>
  );
});

export interface TerminalHandle {
  focus: () => void;
  /** Puts text on the command line, ready to be edited or run. */
  insert: (text: string) => void;
}

interface TerminalProps {
  entries: HistoryEntry[];
  onCommand: (command: string) => void;
  cwd?: string;
  /** Shown before the first command. */
  intro?: ReactNode;
  busy?: boolean;
  actions?: ReactNode;
  /** What Up and Down go through. Differs from `entries` after the screen has been cleared. */
  recallable?: string[];
  /** Words to tap instead of typing. Shown on touch screens only. */
  snippets?: string[];
  note?: TerminalNote;
  ref?: Ref<TerminalHandle>;
}

/**
 * Presentation only: it displays entries and reports what was typed. What a command does is decided
 * by whoever passes `onCommand`.
 */
export function Terminal({ entries, onCommand, cwd = '~', intro, busy = false, actions, recallable = entries.map((entry) => entry.command), snippets, note, ref }: TerminalProps) {
  const [value, setValue] = useState('');
  /** How many commands back from the newest; 0 is the line being written. */
  const [recall, setRecall] = useState(0);
  const draft = useRef('');
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => input.current?.focus(),
    insert: (text) => {
      setValue(text);
      setRecall(0);
      input.current?.focus();
    },
  }));

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [entries]);

  // An on-screen keyboard shrinks the terminal. Keep the line being typed in view.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (document.activeElement === input.current) element.scrollTo({ top: element.scrollHeight });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const submit = () => {
    if (busy || !value.trim()) return;
    onCommand(value);
    setValue('');
    setRecall(0);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = Math.min(Math.max(recall + (event.key === 'ArrowUp' ? 1 : -1), 0), recallable.length);
      if (next === recall) return;
      if (recall === 0) draft.current = value;
      setRecall(next);
      setValue(next === 0 ? draft.current : (recallable.at(-next) ?? ''));
    } else if (event.key === 'c' && event.ctrlKey && !window.getSelection()?.toString()) {
      event.preventDefault();
      setValue('');
      setRecall(0);
    }
    // Tab is left alone on purpose, so keyboard users can always get out.
  };

  return (
    <TerminalFrame actions={actions}>
      <div
        ref={scroller}
        className="relative min-h-0 flex-1 overflow-y-auto p-4 font-mono text-terminal"
        onClick={(event) => {
          // Click anywhere to type, as in a real terminal, unless text is being selected.
          if (window.getSelection()?.toString()) return;
          if (event.target instanceof HTMLButtonElement) return;
          input.current?.focus();
        }}
      >
        {intro && <div className="ml-3.5 pb-3 text-muted">{intro}</div>}
        <TerminalLog entries={entries} cwd={cwd} note={note} />
        <form
          className="ml-3.5 flex gap-2 rounded-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-accent-text"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Prompt cwd={cwd} />
          <input
            ref={input}
            aria-label="Command"
            aria-busy={busy || undefined}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={onKeyDown}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            className="min-w-0 flex-1 bg-transparent caret-accent-text outline-none pointer-coarse:text-[16px]"
          />
          <button type="submit" className="sr-only" tabIndex={-1}>
            Run command
          </button>
        </form>
      </div>
      {snippets && (
        <div role="group" aria-label="Command parts" className="hidden shrink-0 gap-2 overflow-x-auto border-t border-line bg-sidebar p-2 pointer-coarse:flex">
          {snippets.map((snippet) => (
            <button
              key={snippet}
              type="button"
              // Keeps the on-screen keyboard open.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                setValue((current) => `${current && !current.endsWith(' ') ? `${current} ` : current}${snippet} `);
                input.current?.focus();
              }}
              className="tap-target shrink-0 rounded-sm border border-control px-3 font-mono text-body"
            >
              {snippet}
            </button>
          ))}
        </div>
      )}
    </TerminalFrame>
  );
}

/** A block of code or configuration to read, not to type in. */
export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <figure className="overflow-hidden rounded-md border border-line bg-canvas">
      <figcaption className="border-b border-line bg-sidebar px-4 py-2 font-mono text-caption text-muted">{label}</figcaption>
      <pre tabIndex={0} aria-label={label} className="overflow-x-auto p-4 font-mono text-terminal -outline-offset-2">
        <code>{code}</code>
      </pre>
    </figure>
  );
}
