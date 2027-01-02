import { ChartNoAxesColumnIncreasing, Crosshair, RotateCcw, Route, type LucideIcon } from 'lucide-react';
import type { Recommendation, RecommendationFactor } from '@/types';

const icons: Record<RecommendationFactor, LucideIcon> = {
  'knowledge-gap': Crosshair,
  retry: RotateCcw,
  path: Route,
  'level-fit': ChartNoAxesColumnIncreasing,
};

/** Why a challenge was recommended, strongest reason first. */
export const Reasons = ({ reasons }: Pick<Recommendation, 'reasons'>) => (
  <ul className="grid gap-2">
    {reasons.map(({ factor, text }) => {
      const Icon = icons[factor];
      return (
        <li key={factor} className="flex items-start gap-3">
          <Icon aria-hidden size={16} className="mt-0.5 shrink-0 text-accent-text" />
          {text}
        </li>
      );
    })}
  </ul>
);
