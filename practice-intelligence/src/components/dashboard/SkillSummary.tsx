import { SkillBars } from '@/components/analytics/SkillBars';
import { ButtonLink, Card } from '@/components/ui';
import { skillName } from '@/data/skills';
import { lowestSkill, skillLevels } from '@/services/skills';
import type { LearnerState } from '@/types';

export function SkillSummary({ state }: { state: LearnerState }) {
  const levels = skillLevels(state.baseline, state.events);
  return (
    <Card
      title="Skill proficiency"
      description={`Out of 100, from challenges you have solved. ${skillName(lowestSkill(levels)[0])} has the most room to grow.`}
      className="col-span-full lg:col-span-5"
      footer={
        <ButtonLink to="/assessment" variant="ghost" size="sm" className="-ml-3">
          See full assessment
        </ButtonLink>
      }
    >
      <SkillBars levels={levels} />
    </Card>
  );
}
