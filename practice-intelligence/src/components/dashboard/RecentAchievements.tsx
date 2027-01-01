import { Award } from 'lucide-react';
import { Card } from '@/components/ui';
import { achievements } from '@/services/achievements';
import type { LearnerState } from '@/types';
import { relativeDay } from '@/utils/dates';

export function RecentAchievements({ state, now }: { state: LearnerState; now: Date }) {
  const recent = achievements(state.events).slice(0, 3);
  return (
    <Card title="Recent achievements" className="col-span-full lg:col-span-7">
      {recent.length === 0 ? (
        <p className="text-muted">Your first arrives when you complete a challenge.</p>
      ) : (
        <ul className="grid gap-4">
          {recent.map(({ id, title, description, earnedAt }) => (
            <li key={id} className="flex items-start gap-3">
              <Award aria-hidden size={20} className="shrink-0 text-warning" />
              <div className="grid flex-1 gap-0.5">
                <p className="font-medium">{title}</p>
                <p className="text-muted">{description}</p>
              </div>
              <span className="text-caption text-muted">{relativeDay(earnedAt, now)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
