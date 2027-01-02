import { Highlights } from '@/components/dashboard/Highlights';
import { NextActionCard } from '@/components/dashboard/NextActionCard';
import { PendingChallenges } from '@/components/dashboard/PendingChallenges';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { RecentAchievements } from '@/components/dashboard/RecentAchievements';
import { RecommendedChallenge } from '@/components/dashboard/RecommendedChallenge';
import { RecentActivity } from '@/components/dashboard/RecentActivity';
import { SkillCards } from '@/components/dashboard/SkillCards';
import { WeeklyActivity } from '@/components/dashboard/WeeklyActivity';
import { PageHeader } from '@/components/layout/PageHeader';
import { useNow } from '@/hooks/useNow';
import { useLearner } from '@/hooks/useStore';
import { recommend } from '@/services/recommendations';
import { greeting } from '@/utils/dates';

export function Dashboard() {
  const state = useLearner();
  const now = useNow();
  const [recommended] = recommend(state, now);
  const { learner } = state;

  return (
    <>
      <PageHeader
        title={`${greeting(now)}, ${learner.name.split(' ')[0]}`}
        documentTitle="Overview"
        description={`Your goal: ${learner.goal.charAt(0).toLowerCase()}${learner.goal.slice(1)}.`}
      />
      <div className="layout-grid">
        <NextActionCard state={state} recommended={recommended} />
        <Highlights state={state} now={now} />
        <RecommendedChallenge recommendation={recommended} />
        <PendingChallenges state={state} recommendedId={recommended?.challengeId} />
        <WeeklyActivity state={state} now={now} />
        <RecentActivity state={state} now={now} />
        <SkillCards state={state} now={now} />
        <RecentAchievements state={state} now={now} />
        <QuickActions />
      </div>
    </>
  );
}
