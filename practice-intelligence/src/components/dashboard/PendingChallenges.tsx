import { ChevronRight, CircleCheck } from 'lucide-react';
import { Link } from 'react-router';
import { SceneThumb, isScene } from '@/art/Scene';
import { ChallengeMeta } from '@/components/challenges/ChallengeMeta';
import { Card } from '@/components/ui';
import { pendingChallenges } from '@/services/progress';
import type { LearnerState } from '@/types';

/** Everything waiting except the recommended one, which has its own card beside this. */
export function PendingChallenges({ state, recommendedId }: { state: LearnerState; recommendedId?: string }) {
  const pending = pendingChallenges(state.events).filter(({ challenge }) => challenge.id !== recommendedId);
  return (
    <Card title="Also ready to practise" description="From lessons you have finished." className="col-span-full lg:col-span-5">
      {pending.length === 0 ? (
        <p className="flex items-start gap-3 text-muted">
          <CircleCheck aria-hidden size={20} className="shrink-0 text-success" />
          Nothing else waiting. New challenges appear as you finish lessons.
        </p>
      ) : (
        <ul className="-mx-2 grid gap-1">
          {pending.map(({ challenge }) => (
            <li key={challenge.id}>
              <Link to={`/challenges/${challenge.id}`} className="flex items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-raised">
                {isScene(challenge.id) && <SceneThumb name={challenge.id} className="h-16 w-20" />}
                <span className="grid flex-1 gap-1">
                  <span className="font-medium">{challenge.title}</span>
                  <ChallengeMeta challenge={challenge} />
                </span>
                <ChevronRight aria-hidden size={16} className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
