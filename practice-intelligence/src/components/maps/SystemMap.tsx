import { Check, Loader, Network, Package, RotateCw, TriangleAlert, Users, type LucideIcon } from 'lucide-react';
import { useSize } from '@/hooks/useSize';
import type { PodState, SystemView } from '@/services/systemView';
import { cx } from '@/utils/cx';
import { Hexagon } from './Hexagon';

type Point = { x: number; y: number };
type Line = { id: string; d: string; kind: 'planned' | 'idle' | 'flow' | 'pull' | 'refused' | 'lost'; delay: number };

const looks: Record<PodState, { icon?: LucideIcon; tone: string; label: string }> = {
  planned: { tone: 'text-muted [--edge:var(--color-control)] [--fill:transparent]', label: 'planned' },
  starting: { icon: Loader, tone: 'text-accent-text [--edge:var(--color-accent)] [--fill:var(--color-accent-deep)]', label: 'starting' },
  waiting: { icon: Loader, tone: 'text-muted [--edge:var(--color-control)] [--fill:var(--color-raised)]', label: 'not ready' },
  running: { icon: Check, tone: 'text-accent-ink [--edge:var(--color-success-text)] [--fill:var(--color-success)]', label: 'running' },
  'no-image': { icon: TriangleAlert, tone: 'text-warning-text [--edge:var(--color-warning)] [--fill:var(--color-warning-deep)]', label: 'has no image' },
  crashing: { icon: RotateCw, tone: 'text-danger-text [--edge:var(--color-danger)] [--fill:var(--color-danger-deep)]', label: 'keeps stopping' },
};

const lineLooks: Record<Line['kind'], string> = {
  planned: 'stroke-line [stroke-dasharray:2_7]',
  idle: 'stroke-control/60',
  flow: 'stroke-success/60',
  pull: 'line-moving stroke-accent/70 [stroke-dasharray:6_10]',
  refused: 'stroke-warning/60 [stroke-dasharray:4_6]',
  lost: 'stroke-warning/60 [stroke-dasharray:4_6]',
};

const curve = (from: Point, to: Point) => {
  const middle = (from.x + to.x) / 2;
  return `M${from.x} ${from.y}C${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
};

interface SystemMapProps {
  view: SystemView;
  /** Puts a command for looking at something on the command line. Without it, the map is only a picture. */
  onInspect?: (command: string) => void;
  className?: string;
}

/** The running system as a picture: visitors on the left, where images come from on the right, pods between them. */
export function SystemMap({ view, onInspect, className }: SystemMapProps) {
  const [ref, { width, height }] = useSize<HTMLDivElement>();
  const { pods, service, app, more } = view;
  const small = width < 520 || height < 170;
  const hex = small ? 36 : 48;
  // A low map has room for two rows; otherwise up to three pods stand in one column.
  const rows = height < 150 ? Math.min(pods.length, 2) : pods.length <= 3 ? pods.length : Math.ceil(pods.length / 2);
  const columns = Math.ceil(pods.length / rows);
  const gap = Math.min(hex * 1.12, (height - 46) / rows);
  const middle = height / 2 + 6;

  const visitors = { x: width * (small ? 0.11 : 0.09), y: middle };
  const door = { x: width * (small ? 0.35 : 0.34), y: middle };
  const centre = width * (service ? 0.63 : 0.4);
  const registry = { x: width * (small ? 0.89 : 0.91), y: middle };
  const places = pods.map((_, index): Point => {
    const row = index % rows;
    const column = Math.floor(index / rows);
    return { x: centre + (column - (columns - 1) / 2) * hex * 1.25, y: middle + (row - (rows - 1) / 2) * gap + (columns > 1 && column === 1 ? hex * 0.12 : 0) };
  });

  const lines: Line[] = [];
  if (service) {
    lines.push({ id: 'in', d: curve(visitors, door), kind: service.state === 'planned' ? 'planned' : service.state === 'open' ? 'flow' : service.state === 'cut' ? 'lost' : 'idle', delay: 0 });
  }
  pods.forEach(({ name, state, served }, index) => {
    const at = places[index]!;
    if (service) lines.push({ id: `${name}-in`, d: curve(door, at), kind: served ? 'flow' : service.state === 'cut' ? 'refused' : 'planned', delay: 0.7 + index * 0.35 });
    lines.push({ id: `${name}-image`, d: curve(registry, at), kind: state === 'planned' ? 'planned' : state === 'starting' ? 'pull' : state === 'no-image' ? 'refused' : 'idle', delay: index * 0.4 });
  });

  const ready = pods.filter(({ state }) => state === 'running').length;
  const box = { left: centre - (columns * hex * 1.25) / 2 - 14, width: columns * hex * 1.25 + 28 };

  return (
    <div ref={ref} className={cx('relative', className)}>
      {width > 0 && (
        <>
          <div aria-hidden className="absolute rounded-lg border border-dashed border-control/40 bg-canvas/40" style={{ left: box.left, width: box.width, top: 24, bottom: 6 }} />
          <p aria-hidden className={cx('absolute top-1 -translate-x-1/2 whitespace-nowrap text-caption text-muted', app && 'font-mono')} style={{ left: centre }}>
            {app ?? 'Your pods'}
            {app && <span className="font-sans"> {ready}/{pods.length + more}</span>}
          </p>

          <svg aria-hidden width={width} height={height} className="absolute inset-0 fill-none" strokeWidth={2} strokeLinecap="round">
            {lines.map(({ id, d, kind }) => (
              <path key={id} d={d} className={cx('transition-[stroke] duration-500', lineLooks[kind])} />
            ))}
            {lines.flatMap(({ id, d, kind, delay }) => {
              if (kind === 'idle' || kind === 'planned') return [];
              const colour = kind === 'flow' ? 'text-success-text' : kind === 'pull' ? 'text-accent' : 'text-warning';
              const count = id === 'in' ? 3 : 1;
              return Array.from({ length: count }, (_, index) => (
                <circle
                  key={`${id}-${kind}-${index}`}
                  r={small ? 3 : 4}
                  className={cx('packet fill-current stroke-none', kind === 'refused' && 'packet-refused', colour)}
                  style={{ offsetPath: `path("${d}")`, '--time': kind === 'refused' ? '2.8s' : '2.1s', '--delay': `${delay + index * 0.7}s` }}
                />
              ));
            })}
          </svg>

          {service && (
            <>
              <Station at={visitors} icon={Users} label="Visitors" small={small} tone={service.state === 'open' ? 'good' : service.state === 'cut' ? 'bad' : 'plain'} command={service.name && `curl ${service.name}`} onInspect={onInspect} />
              <Station at={door} icon={Network} label="Service" small={small} tone={service.state === 'open' ? 'good' : service.state === 'cut' ? 'bad' : service.state === 'planned' ? 'planned' : 'plain'} command={service.name && `kubectl describe service ${service.name}`} onInspect={onInspect} />
            </>
          )}
          <Station at={registry} icon={Package} label="Images" small={small} tone="plain" />

          {pods.map(({ name, state }, index) => {
            const { icon: Icon, tone, label } = looks[state];
            const at = places[index]!;
            const shape = (
              <span key={state} className="arrive block" style={{ '--delay': `${index * 0.08}s` }}>
                <span className={cx('relative block', state === 'running' ? 'beat' : (state === 'no-image' || state === 'crashing') && 'shake')} style={{ '--delay': `${index * 0.3}s` }}>
                  <Hexagon size={hex} dashed={state === 'planned'} className={tone}>
                    {Icon && <Icon size={hex * 0.4} strokeWidth={2.5} className={cx(state === 'starting' && 'turn')} />}
                  </Hexagon>
                </span>
              </span>
            );
            const position = { left: at.x - hex / 2, top: at.y - hex / 2 };
            return onInspect && state !== 'planned' ? (
              <button key={name} type="button" title={`${name}: ${label}`} aria-label={`Inspect pod ${name}, ${label}`} onClick={() => onInspect(`kubectl describe pod ${name}`)} className="absolute rounded-md transition-transform hover:scale-110" style={position}>
                {shape}
              </button>
            ) : (
              <span key={name} aria-hidden className="absolute" style={position}>
                {shape}
              </span>
            );
          })}
          {more > 0 && (
            <p className="absolute right-2 bottom-1 text-caption text-muted">and {more} more</p>
          )}
        </>
      )}
    </div>
  );
}

const stationTones = {
  plain: 'border-control bg-raised text-ink',
  planned: 'border-dashed border-control bg-canvas text-muted',
  good: 'border-success bg-success-deep text-success-text',
  bad: 'border-warning bg-warning-deep text-warning-text',
};

function Station({ at, icon: Icon, label, small, tone, command, onInspect }: { at: Point; icon: LucideIcon; label: string; small: boolean; tone: keyof typeof stationTones; command?: string; onInspect?: (command: string) => void }) {
  const size = small ? 38 : 52;
  const body = (
    <>
      {tone === 'good' && <span className="halo absolute inset-0 rounded-full border border-success" />}
      <Icon aria-hidden size={size * 0.42} />
    </>
  );
  const shared = { className: cx('absolute grid place-items-center rounded-full border-2 transition-[background-color,border-color,color,transform] duration-500', stationTones[tone]), style: { left: at.x - size / 2, top: at.y - size / 2, width: size, height: size } };
  return (
    <>
      {command && onInspect ? (
        <button type="button" title={command} aria-label={`Inspect ${label.toLowerCase()}`} onClick={() => onInspect(command)} {...shared} className={cx(shared.className, 'hover:scale-110')}>
          {body}
        </button>
      ) : (
        <span aria-hidden {...shared}>
          {body}
        </span>
      )}
      <span aria-hidden className="absolute -translate-x-1/2 text-caption text-muted" style={{ left: at.x, top: at.y + size / 2 + 6 }}>
        {label}
      </span>
    </>
  );
}
