const shapes = [
  [6, 70, 90, 0], [14, 22, 46, 3], [30, 88, 60, 6], [47, 12, 34, 2], [58, 64, 120, 8], [72, 30, 54, 5], [84, 82, 80, 1], [92, 46, 40, 7], [38, 46, 26, 4],
] as const;

/** Hexagons drifting far behind the page: the same shape as everything that runs here. */
export const Backdrop = () => (
  <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    {shapes.map(([x, y, size, delay]) => (
      <svg key={x} viewBox="0 0 100 100" className="wander absolute fill-none stroke-info-text/15" strokeWidth={130 / size} style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, '--delay': `${-delay * 3}s` }}>
        <polygon points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5" />
      </svg>
    ))}
  </div>
);
