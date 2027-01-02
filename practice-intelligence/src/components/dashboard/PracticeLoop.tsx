import { ArrowRight, BadgeCheck, BookOpen, Check, SquareTerminal, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui';
import { currentLoop, type Loop } from '@/services/loop';
import type { LearnerState, Recommendation } from '@/types';
import { cx } from '@/utils/cx';

function headline({ stage, lesson, challenge, resuming }: Loop) {
  if (resuming)
    return {
      label: 'Pick up where you left off',
      title: challenge!.title,
      detail: 'Your terminal and files are as you left them.',
      action: 'Resume challenge',
    };
  if (stage === 'learn' && lesson) {
    return {
      label: 'Your next step',
      title: lesson.lesson.title,
      detail: `A ${lesson.lesson.minutes} minute lesson in ${lesson.module.title}.${challenge ? ' You’ll use it on a broken system straight afterwards.' : ''}`,
      action: 'Continue learning',
    };
  }
  return challenge
    ? { label: 'Every lesson read. Time to use them', title: challenge.title, detail: challenge.scenario, action: 'Read the briefing' }
    : { label: 'Path complete', title: 'Choose a challenge', detail: 'You have finished every lesson.', action: 'See what fits you' };
}

/** The Overview's one main action, shown as a place on the way from a lesson to proof. */
export function PracticeLoop({ state, recommended }: { state: LearnerState; recommended?: Recommendation }) {
  const loop = currentLoop(state, recommended);
  const { label, title, detail, action } = headline(loop);
  const { lesson, challenge, skill, unproven } = loop;
  return (
    <section className="col-span-full overflow-hidden rounded-lg border border-accent/35 bg-card">
      <div className="flex flex-wrap items-end justify-between gap-6 bg-linear-115 from-accent/10 via-transparent via-55% to-transparent p-4 md:p-8">
        <div className="grid max-w-[56ch] gap-2">
          <p className="font-medium text-accent-text">{label}</p>
          <h2 className="text-title md:text-hero">{title}</h2>
          <p className="text-reading text-muted">{detail}</p>
        </div>
        <ButtonLink to={loop.to} variant="primary" size="lg" iconEnd={ArrowRight}>
          {action}
        </ButtonLink>
      </div>
      <ol className="grid border-t border-line md:grid-cols-3">
        <Step icon={BookOpen} name="Learn" done={lesson?.done} current={loop.stage === 'learn'}>
          {lesson ? lesson.lesson.title : 'Any lesson on your path'}
          <Note>{lesson ? (lesson.done ? 'Lesson read' : `${lesson.lesson.minutes} min`) : 'Your choice'}</Note>
        </Step>
        <Step icon={SquareTerminal} name="Practise" current={loop.stage === 'practise'}>
          {challenge ? challenge.title : 'A challenge that fits'}
          <Note>{challenge ? `About ${challenge.targetMinutes} min in a simulated cluster` : 'Chosen from what you know'}</Note>
        </Step>
        <Step icon={BadgeCheck} name="Prove">
          {unproven.length > 0 ? unproven.join(', ') : 'A better score'}
          <Note>{skill ? `Raises ${skill.name}, now ${skill.level} of 100` : 'Raises your skill level'}</Note>
        </Step>
      </ol>
    </section>
  );
}

const Note = ({ children }: { children: ReactNode }) => <span className="block text-caption font-normal text-muted">{children}</span>;

function Step({
  icon,
  name,
  done = false,
  current = false,
  children,
}: {
  icon: LucideIcon;
  name: string;
  done?: boolean;
  current?: boolean;
  children: ReactNode;
}) {
  const Icon = done ? Check : icon;
  return (
    <li
      aria-current={current ? 'step' : undefined}
      className={cx('flex gap-3 border-line p-4 not-first:border-t md:px-8 md:py-5 md:not-first:border-t-0 md:not-first:border-l', current && 'bg-accent/8')}
    >
      <span
        aria-hidden
        className={cx(
          'grid size-9 shrink-0 place-items-center rounded-md',
          done ? 'bg-success/15 text-success-text' : current ? 'bg-accent text-accent-ink' : 'bg-raised text-muted',
        )}
      >
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className={cx('text-caption font-medium', current ? 'text-accent-text' : 'text-muted')}>
          {name}
          {done && <span className="sr-only"> (done)</span>}
        </p>
        <p className="font-medium">{children}</p>
      </div>
    </li>
  );
}
