import { challenges } from '@/data/challenges';
import { skillName } from '@/data/skills';
import type { ChallengeSummary, LearnerState } from '@/types';
import { challengeStatus } from './sessions';

/** Empty string means "any". These are also the names used in the page address. */
export interface CatalogueFilters {
  q: string;
  skill: string;
  level: string;
  status: string;
  playable: boolean;
}

export const noFilters: CatalogueFilters = { q: '', skill: '', level: '', status: '', playable: false };

export function filterChallenges(state: Pick<LearnerState, 'events' | 'activeSession'>, filters: CatalogueFilters): ChallengeSummary[] {
  const words = filters.q.trim().toLowerCase().split(/\s+/);
  return challenges.filter((challenge) => {
    const skills = [challenge.primarySkill, ...challenge.secondarySkills];
    const text = [challenge.title, challenge.scenario, ...skills.map(skillName)].join(' ').toLowerCase();
    return (
      words.every((word) => text.includes(word)) &&
      (!filters.skill || skills.some((skill) => skill === filters.skill)) &&
      (!filters.level || challenge.difficulty === filters.level) &&
      (!filters.status || challengeStatus(state, challenge.id) === filters.status) &&
      (!filters.playable || challenge.playable)
    );
  });
}
