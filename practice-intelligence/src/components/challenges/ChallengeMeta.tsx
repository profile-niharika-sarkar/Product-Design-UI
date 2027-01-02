import { Clock } from 'lucide-react';
import { DifficultyBadge } from '@/components/ui';
import { skillName } from '@/data/skills';
import type { ChallengeSummary } from '@/types';

export const ChallengeMeta = ({ challenge }: { challenge: ChallengeSummary }) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted">
    <span>{skillName(challenge.primarySkill)}</span>
    <DifficultyBadge level={challenge.difficulty} />
    <span className="flex items-center gap-1.5">
      <Clock aria-hidden size={14} />
      About {challenge.targetMinutes} min
    </span>
  </div>
);
