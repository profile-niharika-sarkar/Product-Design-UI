import { CircleCheck, CirclePause, FlaskConical, GraduationCap, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Card } from '@/components/ui';
import { findChallenge } from '@/data/challenges';
import { findLesson, lessonPath } from '@/data/paths';
import { resultPath } from '@/services/sessions';
import type { ActivityEvent, LearnerState } from '@/types';
import { duration, relativeDay } from '@/utils/dates';

interface Row {
  icon: LucideIcon;
  tone: string;
  title: string;
  detail: string;
  to: string;
}

function describe(event: ActivityEvent): Row | undefined {
  switch (event.kind) {
    case 'lesson-completed': {
      const found = findLesson(event.lessonId);
      return (
        found && {
          icon: GraduationCap,
          tone: 'text-info-text',
          title: found.lesson.title,
          detail: `Lesson completed · ${duration(event.minutes)}`,
          to: lessonPath(found.module.id, found.lesson.id),
        }
      );
    }
    case 'challenge-finished': {
      const { attempt } = event;
      const challenge = findChallenge(attempt.challengeId);
      const solved = attempt.outcome === 'completed';
      return (
        challenge && {
          icon: solved ? CircleCheck : CirclePause,
          tone: solved ? 'text-success' : 'text-warning',
          title: challenge.title,
          detail: `${solved ? `Solved with ${attempt.score.total}` : 'Left unfinished'} · ${duration(attempt.elapsedSeconds / 60)}`,
          to: resultPath(attempt),
        }
      );
    }
    case 'lab-used':
      return { icon: FlaskConical, tone: 'text-accent-text', title: 'Kubernetes sandbox', detail: `Free practice · ${duration(event.minutes)}`, to: '/labs' };
  }
}

/** The newest events in the log that everything else on the Overview is calculated from. */
export function RecentActivity({ state, now }: { state: LearnerState; now: Date }) {
  const rows = state.events
    .toReversed()
    .flatMap((event) => {
      const row = describe(event);
      return row ? [{ ...row, at: event.at }] : [];
    })
    .slice(0, 5);
  return (
    <Card title="Recent activity" className="col-span-full lg:col-span-5">
      {rows.length === 0 ? (
        <p className="text-muted">Lessons, challenges and lab sessions are listed here as you do them.</p>
      ) : (
        <ol className="-mx-2 grid grid-cols-1 gap-1">
          {rows.map(({ icon: Icon, tone, title, detail, to, at }) => (
            <li key={`${at}${title}`}>
              <Link to={to} className="nav-item flex items-center gap-3 rounded-md px-2 py-2 cramped:flex-wrap transition-colors hover:bg-raised">
                <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-md bg-raised ${tone}`}>
                  <Icon size={20} />
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="font-medium">{title}</span>
                  <span className="text-caption text-muted">{detail}</span>
                </span>
                <span className="text-caption text-muted">{relativeDay(at, now)}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
