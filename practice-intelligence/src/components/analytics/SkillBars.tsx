import { skills } from '@/data/skills';
import type { SkillLevels } from '@/services/skills';

/** One colour for every bar: length is the only thing being compared. Values are printed, so no table is needed. */
export function SkillBars({ levels }: { levels: SkillLevels }) {
  const rows = skills.toSorted((a, b) => levels[b.id] - levels[a.id]);
  return (
    <ul className="grid gap-3">
      {rows.map(({ id, name }) => {
        const level = Math.round(levels[id]);
        return (
          <li key={id} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2rem] items-center gap-3">
            <span>{name}</span>
            <span aria-hidden className="h-3 rounded-r-sm bg-canvas">
              <span style={{ width: `${level}%` }} className="block h-full rounded-r-sm bg-chart-practice transition-[width] duration-500" />
            </span>
            <span className="text-right font-medium tabular-nums">
              {level}
              <span className="sr-only"> out of 100</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
