import { Circle, CircleCheck, CircleDot, Target } from 'lucide-react';
import { Link } from 'react-router';
import { lessonPath } from '@/data/kubernetesPath';
import type { Lesson } from '@/types';
import { cx } from '@/utils/cx';

interface LessonRowProps {
  moduleId: string;
  lesson: Lesson;
  done: boolean;
  next: boolean;
  /** Marks the lesson being read, in the lesson page's outline. */
  current?: boolean;
}

export function LessonRow({ moduleId, lesson, done, next, current }: LessonRowProps) {
  const [Icon, tone, state] = done
    ? [CircleCheck, 'text-success', 'Completed']
    : next
      ? [CircleDot, 'text-info-text', 'Up next']
      : [Circle, 'text-muted', 'Not started'];
  return (
    <Link
      to={lessonPath(moduleId, lesson.id)}
      aria-current={current ? 'page' : undefined}
      className={cx('flex items-center gap-3 rounded-md px-3 py-3 transition-colors', current ? 'bg-raised' : 'hover:bg-raised')}
    >
      <Icon aria-hidden size={20} className={cx('shrink-0', tone)} />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="font-medium">{lesson.title}</span>
        <span className="flex flex-wrap gap-x-3 text-caption text-muted">
          <span>{state}</span>
          <span>{lesson.minutes} min</span>
          {lesson.practiceChallengeId && (
            <span className="flex items-center gap-1">
              <Target aria-hidden size={12} />
              Leads to a challenge
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
