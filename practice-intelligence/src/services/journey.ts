import { findChallenge } from '@/data/challenges';
import { lessonPath } from '@/data/paths';
import type { LearnerState } from '@/types';
import type { Loop } from './loop';
import { completedChallengeIds, pathProgress } from './progress';

export interface Stop {
  id: string;
  kind: 'lesson' | 'challenge' | 'goal';
  title: string;
  to: string;
  state: 'done' | 'current' | 'open' | 'ahead';
  /** Named at the first stop of each module. */
  region?: string;
  minutes?: number;
}

/** The learner's path as a route: lessons, the broken systems they lead to, and the goal at the end. */
export function journey(state: LearnerState, loop: Loop): Stop[] {
  const { path, done } = pathProgress(state);
  const solved = completedChallengeIds(state.events);
  const currentId = loop.stage === 'learn' ? loop.lesson?.lesson.id : loop.challenge?.id;
  const placed = new Set<string>();

  const challengeStop = (id: string | undefined, lessonRead: boolean): Stop[] => {
    const challenge = findChallenge(id);
    if (!challenge || placed.has(challenge.id)) return [];
    placed.add(challenge.id);
    const current = currentId === challenge.id;
    return [
      {
        id: challenge.id,
        kind: 'challenge',
        title: challenge.title,
        to: current ? loop.to : `/challenges/${challenge.id}`,
        state: current ? 'current' : solved.has(challenge.id) ? 'done' : lessonRead ? 'open' : 'ahead',
        minutes: challenge.targetMinutes,
      },
    ];
  };

  const stops = path.modules.flatMap((module) =>
    module.lessons.flatMap((lesson, index): Stop[] => {
      const read = done.has(lesson.id);
      return [
        {
          id: lesson.id,
          kind: 'lesson',
          title: lesson.title,
          to: lessonPath(module.id, lesson.id),
          state: currentId === lesson.id ? 'current' : read ? 'done' : 'ahead',
          region: index === 0 ? module.title : undefined,
          minutes: lesson.minutes,
        },
        ...challengeStop(lesson.practiceChallengeId, read),
      ];
    }),
  );
  // A lesson or challenge from elsewhere still belongs on the way to the goal.
  if (!stops.some(({ state }) => state === 'current')) {
    stops.push(
      ...(loop.stage === 'learn' && loop.lesson
        ? [{ id: loop.lesson.lesson.id, kind: 'lesson' as const, title: loop.lesson.lesson.title, to: loop.to, state: 'current' as const, region: loop.lesson.module.title, minutes: loop.lesson.lesson.minutes }]
        : challengeStop(loop.challenge?.id, true)),
    );
  }
  const finished = stops.every((stop) => stop.state === 'done');
  return [...stops, { id: 'goal', kind: 'goal', title: state.learner.goal, to: '/assessment', state: finished ? 'current' : 'ahead' }];
}
