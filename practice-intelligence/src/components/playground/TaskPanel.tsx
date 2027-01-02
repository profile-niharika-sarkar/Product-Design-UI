import { Circle, CircleCheck } from 'lucide-react';
import { Alert, Disclosure, RichText } from '@/components/ui';
import { CodeBlock } from '@/components/terminal/Terminal';
import type { Play } from '@/hooks/usePlayground';
import type { Briefing } from '@/types';
import { cx } from '@/utils/cx';
import { FileList } from './FileList';

export function TaskPanel({ briefing, play }: { briefing: Briefing; play: Play }) {
  const { criteria } = briefing;
  const count = criteria.filter(({ id }) => play.met.has(id)).length;
  return (
    <div className="grid gap-6">
      {count === criteria.length && (
        <Alert tone="success" title="Everything works">
          Press Validate to have it checked and get your score.
        </Alert>
      )}
      <section className="grid gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-semibold">You succeed when</h3>
          <span aria-hidden className="text-caption text-muted tabular-nums">
            {count} of {criteria.length}
          </span>
        </div>
        <span aria-hidden className="flex gap-1">
          {criteria.map(({ id }) => (
            <span key={id} className={cx('h-1 flex-1 rounded-full transition-colors', play.met.has(id) ? 'bg-success' : 'bg-line')} />
          ))}
        </span>
        <ul className="grid gap-3">
          {criteria.map(({ id, label }) => {
            const done = play.met.has(id);
            const Icon = done ? CircleCheck : Circle;
            return (
              <li key={id} className="flex items-start gap-2">
                <Icon aria-hidden size={18} className={cx('mt-px shrink-0', done ? 'text-success' : 'text-muted')} />
                <span className={done ? undefined : 'text-muted'}>
                  <RichText>{label}</RichText>
                  <span className="sr-only">{done ? ' (done)' : ' (not yet)'}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p role="status" className="sr-only">
          {count} of {criteria.length} criteria met
        </p>
      </section>
      <section className="grid gap-2">
        <h3 className="font-semibold">Your task</h3>
        {briefing.task.map((paragraph) => (
          <p key={paragraph}>
            <RichText>{paragraph}</RichText>
          </p>
        ))}
      </section>
      <FileList files={play.files} onOpen={play.edit} />
      <div className="border-t border-line">
        <Disclosure title="What you will practise">
          <ul className="grid list-disc gap-1 pl-4">
            {briefing.objectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
        </Disclosure>
        <Disclosure title="Expected outcome">
          <div className="-ml-6 grid grid-cols-1 gap-3">
            <p>{briefing.expectedOutcome}</p>
            <CodeBlock label="When it works" code={briefing.expectedOutput} />
          </div>
        </Disclosure>
      </div>
    </div>
  );
}
