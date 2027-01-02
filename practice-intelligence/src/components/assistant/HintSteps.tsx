import { Lightbulb } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button, RichText } from '@/components/ui';
import { plural } from '@/utils/dates';
import type { Hint, NextHint } from '@/types';
import { cx } from '@/utils/cx';
import { CommandLine } from './CommandLine';

const shows = { 1: 'where to look', 2: 'what to compare', 3: 'how to fix it' } as const;
const levels = [1, 2, 3] as const;
const price = ({ cost }: NextHint) => (cost > 0 ? plural(cost, 'point') : 'free');

/** Opens the next hint. The cost is part of the button, so nobody finds out afterwards. */
export const HintButton = ({ next, onOpen }: { next: NextHint; onOpen: () => void }) => (
  <Button size="sm" icon={Lightbulb} onClick={onOpen} className="h-auto! max-w-full justify-self-start py-2 text-left whitespace-normal!">
    {next.locked ? 'Show me anyway' : `Show ${shows[next.level]}`} ({price(next)})
  </Button>
);

interface HintStepsProps {
  opened: Hint[];
  next: NextHint | undefined;
  /** Points spent in this challenge. Absent in a lab. */
  spent?: { points: number; of: number };
  /** The learner seems stuck, and wants to be asked. */
  offered: boolean;
  onOpen: () => void;
  onDecline: () => void;
  onUse: (command: string) => void;
}

/** Three hints, opened one at a time: where to look, what to compare, how to fix it. */
export function HintSteps({ opened, next, spent, offered, onOpen, onDecline, onUse }: HintStepsProps) {
  const latest = useRef<HTMLLIElement>(null);
  const before = useRef(opened.length);

  // The button that was pressed changes meaning, so focus goes to the hint it opened.
  useEffect(() => {
    if (opened.length > before.current) {
      latest.current?.focus({ preventScroll: true });
      latest.current?.scrollIntoView({ block: 'nearest' });
    }
    before.current = opened.length;
  }, [opened.length]);

  return (
    <section aria-label="Hints" className="grid gap-3">
      <div className="flex items-center gap-2">
        <h4 className="font-semibold">Hints</h4>
        <span className="sr-only">{opened.length} of 3 opened</span>
        {spent && spent.points > 0 && (
          <span className="ml-auto text-caption text-muted tabular-nums">
            {spent.points} of {spent.of} points used
          </span>
        )}
      </div>
      <ol className="grid grid-cols-1">
        {levels.map((level) => {
          const hint = opened.find((item) => item.level === level);
          const isNext = next?.level === level;
          return (
            <li
              key={level}
              ref={level === opened.length ? latest : undefined}
              tabIndex={hint ? -1 : undefined}
              data-focus-target
              className="relative grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0 not-last:before:absolute not-last:before:top-7 not-last:before:bottom-1 not-last:before:left-3 not-last:before:w-px not-last:before:bg-control"
            >
              <span
                aria-hidden
                className={cx('grid size-6 place-items-center rounded-full border text-caption font-semibold', hint ? 'border-ai bg-ai text-accent-ink' : isNext ? 'border-ai-text text-ai-text' : 'border-control text-muted')}
              >
                {level}
              </span>
              {hint ? (
                <div className="grid grid-cols-1 gap-1.5">
                  <p className="font-medium">
                    <span className="sr-only">{level}. </span>
                    {hint.title}
                  </p>
                  <p>
                    <RichText>{hint.body}</RichText>
                  </p>
                  {hint.command && <CommandLine command={hint.command} onUse={onUse} />}
                </div>
              ) : isNext ? (
                <div className="grid justify-items-start gap-2">
                  {next.locked ? (
                    <p className="text-muted">Try a command with this first. Then you can see {shows[level]}.</p>
                  ) : (
                    offered && <p className="font-medium text-warning-text">This one takes some digging. Would a hint help?</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <HintButton next={next} onOpen={onOpen} />
                    {offered && (
                      <Button size="sm" variant="ghost" onClick={onDecline}>
                        Not now
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="pt-0.5 text-muted first-letter:uppercase">{shows[level]}</p>
              )}
            </li>
          );
        })}
      </ol>
      {!next && <p className="text-muted">That was the last hint. Make the change yourself, then check the result.</p>}
    </section>
  );
}
