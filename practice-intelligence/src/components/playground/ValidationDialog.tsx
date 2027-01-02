import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CommandLine } from '@/components/assistant/CommandLine';
import { Button, Modal, RichText } from '@/components/ui';
import type { validate } from '@/services/playground';
import type { Criterion } from '@/types';
import { plural } from '@/utils/dates';

export type ValidationResult = ReturnType<typeof validate>;

interface ValidationDialogProps {
  criteria: Criterion[];
  /** Null while closed. */
  result: ValidationResult | null;
  onClose: () => void;
  /** Puts a command on the command line, and closes. */
  onUse: (command: string) => void;
  onSubmit: () => void;
}

/** Long enough to see each check happen, short enough not to wait for it. */
const stepMs = 260;
const isStill = () => document.documentElement.hasAttribute('data-reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs through the checks one by one. A failed one says what it means and how to look into it, never how to fix it. */
export function ValidationDialog({ criteria, result, ...rest }: ValidationDialogProps) {
  // Keyed on each run, so that every one starts from the first check.
  return <Checks key={result ? result.session.validationAttempts : 'closed'} criteria={criteria} result={result} {...rest} />;
}

function Checks({ criteria, result, onClose, onUse, onSubmit }: ValidationDialogProps) {
  const [checked, setChecked] = useState(() => (isStill() ? criteria.length : 0));
  const main = useRef<HTMLButtonElement>(null);
  const finished = checked >= criteria.length;
  const failed = criteria.filter(({ id }) => !result?.met.has(id));
  const passed = failed.length === 0;

  useEffect(() => {
    if (!result || finished) return;
    const timer = setTimeout(() => setChecked((count) => count + 1), stepMs);
    return () => clearTimeout(timer);
  }, [result, checked, finished]);

  useEffect(() => {
    if (result && finished) main.current?.focus();
  }, [result, finished]);

  const summary = passed ? 'Every check passed.' : `${criteria.length - failed.length} of ${plural(criteria.length, 'check')} passed.`;

  return (
    <Modal
      open={result !== null}
      onClose={onClose}
      size="md"
      title={!finished ? 'Checking your work' : passed ? 'It works' : 'Not there yet'}
      footer={
        finished &&
        (passed ? (
          <>
            <Button onClick={onClose}>Keep working</Button>
            <Button ref={main} variant="primary" onClick={onSubmit}>
              See your score
            </Button>
          </>
        ) : (
          <Button ref={main} variant="primary" onClick={onClose}>
            Back to the terminal
          </Button>
        ))
      }
    >
      <div className="grid grid-cols-1 gap-4">
        <p role="status" className="text-muted">
          {!finished ? 'Looking at the cluster and your files…' : passed ? `${summary} Finish here, or keep working first.` : `${summary} ${result?.unchanged ? 'Nothing has changed since your last check, so start with the first one that fails.' : 'This costs nothing, so check as often as you like.'}`}
        </p>
        <ul className="grid grid-cols-1 gap-4">
          {criteria.map(({ id, label, verifyWith, ifNot }, index) => {
            const done = index < checked;
            const ok = result?.met.has(id);
            const Icon = !done ? LoaderCircle : ok ? CircleCheck : CircleAlert;
            return (
              <li key={id} className="flex items-start gap-3">
                <Icon aria-hidden size={20} className={`shrink-0 ${!done ? `text-muted ${index === checked ? 'animate-spin' : 'opacity-50'}` : ok ? 'text-success' : 'text-warning'}`} />
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-2">
                  <p className={done ? 'font-medium' : 'text-muted'}>
                    <RichText>{label}</RichText>
                    {done && <span className="sr-only">{ok ? ' (passes)' : ' (does not pass)'}</span>}
                  </p>
                  {finished && !ok && (
                    <>
                      <p className="text-muted">{ifNot}</p>
                      <CommandLine command={verifyWith} onUse={onUse} />
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
