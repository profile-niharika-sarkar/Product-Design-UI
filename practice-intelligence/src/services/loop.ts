import { findChallenge } from '@/data/challenges';
import { allLessons, lessonPath } from '@/data/paths';
import { findConcept, skills } from '@/data/skills';
import type { ActivityEvent, ChallengeSummary, LearnerState, Recommendation } from '@/types';
import { conceptProgress, type ConceptProgress } from './assessment';
import { completedLessonIds, nextAction, type PathLesson } from './progress';
import { skillLevels } from './skills';

export type LoopStage = 'learn' | 'practise' | 'prove';

/** One lesson, the challenge that uses it, and what solving that would show. */
export interface Loop {
  stage: Exclude<LoopStage, 'prove'>;
  lesson?: PathLesson & { done: boolean };
  challenge?: ChallengeSummary;
  /** A challenge is open and waiting. */
  resuming: boolean;
  skill?: { name: string; level: number };
  /** Names of the concepts the challenge would prove for the first time. */
  unproven: string[];
  to: string;
}

/** The learner's single next step, seen as part of the way from a lesson to proof. */
export function currentLoop(state: LearnerState, recommended?: Recommendation): Loop {
  const action = nextAction(state);
  const done = completedLessonIds(state.events);
  const challenge =
    action.kind === 'resume'
      ? action.challenge
      : findChallenge((action.kind === 'lesson' && action.target.lesson.practiceChallengeId) || recommended?.challengeId);
  // Two lessons can lead to the same challenge. The one that was read is the one it follows from.
  const leadsHere = allLessons.filter(({ lesson }) => lesson.practiceChallengeId === challenge?.id);
  const source = action.kind === 'lesson' ? action.target : (leadsHere.findLast(({ lesson }) => done.has(lesson.id)) ?? leadsHere[0]);
  const skill = skills.find(({ id }) => id === challenge?.primarySkill);

  return {
    stage: action.kind === 'lesson' ? 'learn' : 'practise',
    lesson: source && { module: source.module, lesson: source.lesson, done: done.has(source.lesson.id) },
    challenge,
    resuming: action.kind === 'resume',
    skill: skill && { name: skill.name, level: Math.round(skillLevels(state.baseline, state.events)[skill.id]) },
    unproven: (challenge?.conceptIds ?? []).flatMap((id) => {
      const concept = findConcept(id);
      return concept && conceptProgress(concept, state.events).status !== 'shown' ? [concept.name] : [];
    }),
    to:
      action.kind === 'resume'
        ? `/challenges/${action.challenge.id}/play`
        : action.kind === 'lesson'
          ? lessonPath(action.target.module.id, action.target.lesson.id)
          : challenge
            ? `/challenges/${challenge.id}`
            : '/challenges',
  };
}

/** Learned but not shown: the distance between knowing and doing. */
export const isGap = ({ status }: ConceptProgress) => status === 'studied' || status === 'practise';

/** Every concept by skill, for comparing what was learned with what was proven. */
export function competency(events: ActivityEvent[]) {
  const rows = skills.map(({ id, name, concepts }) => ({ id, name, concepts: concepts.map((concept) => conceptProgress(concept, events)) }));
  const all = rows.flatMap((row) => row.concepts);
  return {
    rows,
    proven: all.filter(({ status }) => status === 'shown').length,
    gap: all.filter(isGap).length,
    untouched: all.filter(({ status }) => status === 'new').length,
  };
}
