import { Award, BookOpenCheck, Flame, Mountain, Shapes, TrendingUp, Wrench, type LucideIcon } from 'lucide-react';
import { Hexagon } from '@/components/maps/Hexagon';

const icons: Record<string, LucideIcon> = {
  'first-fix': Wrench,
  'on-your-own': Mountain,
  'came-back': TrendingUp,
  'three-skills': Shapes,
  'four-day-streak': Flame,
  'five-lessons': BookOpenCheck,
};

/** An achievement as something you could pin on: mint, because it was proven. */
export function Medal({ id, size = 52 }: { id: string; size?: number }) {
  const Icon = icons[id] ?? Award;
  return (
    <span aria-hidden className="medal relative shrink-0">
      <Hexagon size={size} className="text-success-text [--edge:var(--color-success)] [--fill:var(--color-success-deep)]">
        <Icon size={size * 0.4} />
      </Hexagon>
    </span>
  );
}
