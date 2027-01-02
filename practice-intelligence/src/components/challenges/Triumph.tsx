import { useEffect, useState } from 'react';
import { MapCaption } from '@/components/maps/MapCaption';
import { SystemMap } from '@/components/maps/SystemMap';
import type { SystemView } from '@/services/systemView';
import { Ring } from '@/components/ui';
import { isStill } from '@/utils/motion';

const colours = ['bg-accent', 'bg-success', 'bg-warning', 'bg-ink'];

/** Counts up to the score, quickly at first. */
function useCount(target: number) {
  const [value, setValue] = useState(() => (isStill() ? target : 0));
  useEffect(() => {
    if (isStill()) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const part = Math.min(Math.max((now - start) / 1400, 0), 1);
      setValue(Math.round(target * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

/** The score, beside the system the learner left running. `fresh` is for the moment it was earned. */
export function Triumph({ total, compared, system, fresh }: { total: number; compared: string | null; system?: SystemView; fresh: boolean }) {
  const shown = useCount(total);
  return (
    <section aria-labelledby="score" className="sky grid items-center gap-6 rounded-lg border border-success/40 p-4 md:grid-cols-[auto_minmax(0,1fr)] md:p-6">
      <div className="grid justify-items-center gap-3 md:w-52">
        <h2 id="score" className="font-medium text-muted">
          Your score
        </h2>
        <Ring part={total / 100} className="size-40" stroke="stroke-success">
          <span className="block text-center tabular-nums">
            <span className="sr-only">{total} out of 100</span>
            <span aria-hidden className="block text-hero">
              {shown}
            </span>
            <span aria-hidden className="text-caption text-muted">
              out of 100
            </span>
          </span>
          {fresh &&
            Array.from({ length: 28 }, (_, index) => {
              const angle = index * 2.4;
              const reach = 90 + ((index * 37) % 80);
              return (
                <span
                  key={index}
                  aria-hidden
                  className={`burst absolute h-2.5 w-1.5 rounded-sm ${colours[index % colours.length]}`}
                  style={{ '--x': `${Math.cos(angle) * reach}px`, '--y': `${Math.sin(angle) * reach}px`, '--delay': `${0.9 + (index % 5) * 0.05}s` }}
                />
              );
            })}
        </Ring>
        {compared && <p className="text-center text-muted">{compared}</p>}
      </div>
      {system && (
        <div className="min-w-0">
          <MapCaption view={system} />
          <SystemMap view={system} className="h-52" />
        </div>
      )}
    </section>
  );
}
