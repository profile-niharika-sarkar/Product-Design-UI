import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BedDouble, Building2, Database, Tag } from 'lucide-react';

interface ProblemSectionProps {
  onExploreEngine?: () => void;
}

/*
 * Coordinates are in the design's panel space (1365 × 480 for the visual),
 * expressed as percentages so everything scales with the panel.
 */
const VW = 1365;
const VH = 480;
const pos = (x: number, y: number, w?: number, h?: number): React.CSSProperties => ({
  left: `${(x / VW) * 100}%`,
  top: `${(y / VH) * 100}%`,
  ...(w !== undefined ? { width: `${(w / VW) * 100}%` } : {}),
  ...(h !== undefined ? { height: `${(h / VH) * 100}%` } : {}),
});

const RECORDS = [
  { id: 'a', supplier: 'SUPPLIER A', name: 'Grand Hotel · Central', room: 'Deluxe King · Breakfast', x: 199, y: 118, w: 388, h: 95 },
  { id: 'b', supplier: 'SUPPLIER B', name: 'The Grand Hotel, Downtown', room: 'Deluxe Room King Bed + BB', x: 132, y: 228, w: 455, h: 92 },
  { id: 'c', supplier: 'SUPPLIER C', name: 'Grand Hotel Downtown', room: 'DLX KNG · Breakfast Included', x: 180, y: 343, w: 437, h: 92 },
];

const LINKS = [
  { d: 'M 587 188 C 640 188 660 215 690 232 C 725 252 750 282 787 286', node: [690, 232] },
  { d: 'M 587 284 C 630 284 650 292 676 294 C 720 298 750 300 787 300', node: [676, 294] },
  { d: 'M 617 378 C 650 376 670 365 696 357 C 730 345 755 322 787 314', node: [696, 357] },
];

const ORBIT_ICONS = [
  { Icon: BedDouble, x: 685, y: 92, label: 'Room content' },
  { Icon: Database, x: 1023, y: 88, label: 'Supplier data' },
  { Icon: Tag, x: 1178, y: 241, label: 'Rates' },
  { Icon: BedDouble, x: 1112, y: 400, label: 'Room types' },
];

// isometric slab (top diamond + side faces) centred on cx, top vertex at y
const slab = (cx: number, y: number, hw = 108, hh = 63, t = 16) => {
  const top = `M ${cx} ${y} L ${cx + hw} ${y + hh} L ${cx} ${y + hh * 2} L ${cx - hw} ${y + hh} Z`;
  const left = `M ${cx - hw} ${y + hh} L ${cx} ${y + hh * 2} L ${cx} ${y + hh * 2 + t} L ${cx - hw} ${y + hh + t} Z`;
  const right = `M ${cx + hw} ${y + hh} L ${cx} ${y + hh * 2} L ${cx} ${y + hh * 2 + t} L ${cx + hw} ${y + hh + t} Z`;
  return { top, left, right };
};

const LAYERS = [0, 1, 2, 3].map((i) => slab(895, 190 + i * 30));

export const ProblemSection: React.FC<ProblemSectionProps> = ({ onExploreEngine }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={`ps${inView ? ' is-in' : ''}${isConnected ? ' is-connected' : ''}`}
      aria-labelledby="problem-heading"
    >
      <div className="ps-ghost ps-ghost--left" aria-hidden="true" />
      <div className="ps-ghost ps-ghost--right" aria-hidden="true" />

      <div className="ps-panel">
        {/* ---------------- Visual ---------------- */}
        <div className="ps-visual">
          <div className="ps-stage">
            <svg className="ps-svg" viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true">
              <defs>
                <radialGradient id="ps-core-glow">
                  <stop offset="0" stopColor="#875ce9" stopOpacity="0.75" />
                  <stop offset="0.5" stopColor="#875ce9" stopOpacity="0.25" />
                  <stop offset="1" stopColor="#875ce9" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="ps-slab-top" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#343970" />
                  <stop offset="1" stopColor="#2e305f" />
                </linearGradient>
                <linearGradient id="ps-slab-side" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#272b56" />
                  <stop offset="1" stopColor="#171933" />
                </linearGradient>
                <linearGradient id="ps-link" x1="0" x2="1">
                  <stop offset="0" stopColor="#6c71ff" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#c8c9ff" stopOpacity="1" />
                </linearGradient>
                <radialGradient id="ps-dot">
                  <stop offset="0" stopColor="#fff" />
                  <stop offset="0.4" stopColor="#d8d9ff" stopOpacity="0.9" />
                  <stop offset="1" stopColor="#875ce9" stopOpacity="0" />
                </radialGradient>
                <filter id="ps-blur" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="6" />
                </filter>
              </defs>

              {/* faint orbit rings */}
              <g className="ps-orbits">
                <circle cx="895" cy="300" r="210" />
                <circle cx="895" cy="300" r="300" />
                <ellipse cx="895" cy="400" rx="150" ry="58" className="ps-ground" />
                <ellipse cx="895" cy="405" rx="105" ry="38" className="ps-ground ps-ground--inner" />
              </g>

              {/* orbiting dots */}
              <g className="ps-spin">
                <circle cx="894" cy="80" r="6" fill="#9c9eff" />
              </g>
              <g className="ps-spin ps-spin--rev">
                <circle cx="1138" cy="167" r="6" fill="#9c9eff" />
              </g>

              <ellipse className="ps-core-glow" cx="895" cy="310" rx="210" ry="170" fill="url(#ps-core-glow)" />

              {/* links from records into the core */}
              {LINKS.map((l, i) => (
                <g key={i} className="ps-link" style={{ ['--i' as string]: i }}>
                  <path className="ps-link__glow" d={l.d} filter="url(#ps-blur)" />
                  <path className="ps-link__line" d={l.d} pathLength={1} />
                  <path className="ps-link__flow" d={l.d} pathLength={1} />
                  <circle className="ps-link__node" cx={l.node[0]} cy={l.node[1]} r="5.5" />
                  <circle r="5" fill="url(#ps-dot)" className="ps-packet">
                    <animateMotion dur={`${2.2 + i * 0.35}s`} begin={`${i * 0.6}s`} repeatCount="indefinite" path={l.d} />
                  </circle>
                </g>
              ))}

              {/* stacked intelligence core (bottom to top) */}
              <g className="ps-stack">
                {[...LAYERS].reverse().map((s, ri) => {
                  const i = LAYERS.length - 1 - ri;
                  return (
                    <g key={i} className="ps-layer" style={{ ['--l' as string]: i }}>
                      <path d={s.left} fill="url(#ps-slab-side)" opacity={0.55} />
                      <path d={s.right} fill="url(#ps-slab-side)" opacity={0.75} />
                      <path
                        d={s.top}
                        fill={i === 0 ? 'url(#ps-slab-top)' : 'rgba(46,48,95,0.85)'}
                        stroke="rgba(214, 214, 255, 0.8)"
                        strokeOpacity={i === 0 ? 0.9 : 0.75}
                        strokeWidth={i === 0 ? 2.2 : 2}
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* building icon on the top slab */}
            <div className="ps-core-icon" style={pos(855, 210, 80, 80)} aria-hidden="true">
              <Building2 strokeWidth={1.6} />
            </div>

            {/* matched identity chip */}
            <div className="ps-match" style={pos(795, 446, 200)} aria-live="polite">
              {isConnected ? '✓ 1 hotel · 1 room type · 3 suppliers' : ''}
            </div>

            {/* supplier records */}
            {RECORDS.map((r, i) => (
              <div
                key={r.id}
                className={`ps-card ps-card--${r.id}`}
                style={{ ...pos(r.x, r.y, r.w, r.h), ['--i' as string]: i }}
              >
                <div className="ps-card__inner">
                  <Building2 className="ps-card__icon" strokeWidth={1.6} aria-hidden="true" />
                  <div className="ps-card__text">
                    <p className="ps-card__name">{r.name}</p>
                    <p className="ps-card__room">{r.room}</p>
                  </div>
                  <span className="ps-card__supplier">{r.supplier}</span>
                </div>
              </div>
            ))}

            {/* orbiting content icons */}
            {ORBIT_ICONS.map(({ Icon, x, y, label }, i) => (
              <div
                key={i}
                className="ps-orb"
                style={{ ...pos(x - 37, y - 37, 74, 74), ['--i' as string]: i }}
                aria-hidden="true"
                data-label={label}
              >
                <Icon strokeWidth={1.8} aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>

        {/* ---------------- Copy ---------------- */}
        <div className="ps-copy">
          <div className="ps-copy__main">
            <p className="ps-kicker">
              <span className="ps-kicker__dash" />
              THE FRAGMENTED WORLD
            </p>
            <h2 id="problem-heading" className="ps-title">
              Fragmented Data.
              <br />
              <span className="ps-title__fade">One Connected</span> <span className="ps-title__accent">Ecosystem.</span>
            </h2>
            <p className="ps-body">
              Supplier names and room descriptions rarely line up. Vervotech connects accommodation content through hotel
              and room mapping.
            </p>
          </div>

          <div className="ps-actions">
            <button
              type="button"
              onClick={() => setIsConnected((v) => !v)}
              aria-pressed={isConnected}
              className="ps-btn"
            >
              <span>{isConnected ? 'Show fragmented records' : 'Connect these records'}</span>
              <ArrowRight className="ps-btn__arrow" aria-hidden="true" />
            </button>
            <button type="button" onClick={onExploreEngine} className="ps-link-btn">
              Explore the intelligence core
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Component styles (merged from ProblemSection.css)                           */
/* ------------------------------------------------------------------ */
const PROBLEM_SECTION_CSS = `
/* =====================================================================
   Scene 02 — The Fragmented World
   --u = one design pixel of the 1365px-wide panel.
   ===================================================================== */

.ps {
  position: relative;
  padding: clamp(40px, 6.4vw, 96px) 0 clamp(48px, 7.4vw, 110px);
  overflow: hidden;
  background:
    radial-gradient(ellipse 40% 50% at 92% 70%, rgba(99, 102, 241, 0.18), transparent 70%),
    #040515;
}

/* ghost panels hinting at neighbouring scenes */
.ps-ghost {
  position: absolute;
  top: 18%;
  bottom: 20%;
  width: 11vw;
  border: 1px solid #2D313E;
  border-radius: 40px;
  background: linear-gradient(180deg, rgba(34, 36, 100, 0.35), rgba(18, 20, 56, 0.25));
  filter: blur(2px);
  opacity: 0;
  transition: opacity 1.2s 0.4s ease, transform 1.2s 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.ps-ghost--left { left: -5.7vw; transform: translateX(-30px); }
.ps-ghost--right { right: -5.7vw; transform: translateX(30px); }
.ps.is-in .ps-ghost { opacity: 0.7; transform: none; }

@media (max-width: 1100px) {
  .ps-ghost { display: none; }
}

/* ---------------- Panel ---------------- */
.ps-panel {
  --u: calc(100cqw / 1365);
  position: relative;
  width: min(81.6vw, 1045px);
  margin: 0 auto;
  container-type: inline-size;
  container-name: ps;
  border: 1px solid #2D313E;
  border-radius: clamp(24px, 3.4vw, 56px);
  background:
    radial-gradient(ellipse 45% 60% at 0% 0%, rgba(93, 92, 255, 0.85), rgba(60, 64, 220, 0.3) 45%, transparent 72%),
    radial-gradient(ellipse 55% 45% at 100% 100%, rgba(135, 92, 233, 0.42), transparent 70%),
    radial-gradient(ellipse 40% 50% at 66% 38%, rgba(99, 102, 241, 0.22), transparent 70%),
    linear-gradient(160deg, #2e305f, #101226 55%, #181b38);
  box-shadow:
    0 40px 120px rgba(1, 2, 12, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    inset 0 0 80px rgba(92, 99, 255, 0.08);
  overflow: hidden;
  opacity: 0;
  transform: translateY(40px) scale(0.98);
  transition: opacity 1s ease, transform 1.1s cubic-bezier(0.16, 1, 0.3, 1);
  font-family: 'Inter', system-ui, sans-serif;
}

.ps.is-in .ps-panel { opacity: 1; transform: none; }

@media (max-width: 900px) {
  .ps-panel { width: calc(100% - 32px); }
}

/* ---------------- Visual stage ---------------- */
.ps-visual {
  position: relative;
  aspect-ratio: 1365 / 480;
  overflow: hidden;
}

.ps-stage {
  --su: calc(100cqw / 1365);
  position: absolute;
  inset: 0;
}

.ps-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  -webkit-mask-image: linear-gradient(180deg, #000 78%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 78%, transparent 100%);
}

.ps-svg * {
  transform-box: fill-box;
  transform-origin: center;
}

.ps-orbits circle,
.ps-orbits ellipse {
  fill: none;
  stroke: rgba(214, 214, 255, 0.08);
  stroke-width: 1.2;
}

.ps-ground {
  stroke: rgba(214, 214, 255, 0.176) !important;
  fill: rgba(135, 92, 233, 0.06) !important;
  animation: ps-ring 4s ease-in-out infinite;
}

.ps-ground--inner { animation-delay: -2s; stroke: rgba(214, 214, 255, 0.24) !important; }

@keyframes ps-ring {
  0%, 100% { transform: scale(0.96); opacity: 0.6; }
  50% { transform: scale(1.05); opacity: 1; }
}

.ps-spin {
  transform-box: view-box !important;
  transform-origin: 895px 300px !important;
  animation: ps-spin 26s linear infinite;
}

.ps-spin circle { filter: drop-shadow(0 0 6px #875ce9); }
.ps-spin--rev { animation-duration: 34s; animation-direction: reverse; }

@keyframes ps-spin { to { transform: rotate(360deg); } }

.ps-core-glow {
  animation: ps-glow 3.6s ease-in-out infinite;
  mix-blend-mode: screen;
}

@keyframes ps-glow {
  0%, 100% { opacity: 0.55; transform: scale(0.95); }
  50% { opacity: 0.95; transform: scale(1.05); }
}

/* links */
.ps-link__glow {
  fill: none;
  stroke: #7b7eff;
  stroke-width: 5;
  opacity: 0.35;
}

.ps-link__line {
  fill: none;
  stroke: url(#ps-link);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
}

.ps-link__flow {
  fill: none;
  stroke: #fff;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-dasharray: 0.08 0.92;
  opacity: 0;
}

.ps-link__node {
  fill: #ececff;
  filter: drop-shadow(0 0 5px #9b9cff);
  opacity: 0;
}

.ps-packet { opacity: 0; }

.ps.is-in .ps-link__line {
  animation: ps-draw 1.1s calc(0.9s + var(--i) * 0.18s) cubic-bezier(0.65, 0, 0.35, 1) forwards;
}

.ps.is-in .ps-link__node {
  animation: ps-pop 0.5s calc(1.4s + var(--i) * 0.18s) cubic-bezier(0.2, 1.6, 0.4, 1) forwards,
    ps-node 2.4s calc(2s + var(--i) * 0.3s) ease-in-out infinite;
}

.ps.is-in .ps-link__flow {
  animation: ps-flow 2.4s calc(2s + var(--i) * 0.3s) linear infinite;
}

.ps.is-in .ps-packet {
  opacity: 0.9;
  transition: opacity 0.6s 2s;
}

@keyframes ps-draw { to { stroke-dashoffset: 0; } }
@keyframes ps-pop { from { opacity: 0; transform: scale(0); } to { opacity: 1; transform: scale(1); } }
@keyframes ps-node { 0%, 100% { r: 5.5; } 50% { r: 7.5; } }

@keyframes ps-flow {
  0% { stroke-dashoffset: 1.08; opacity: 0.9; }
  100% { stroke-dashoffset: 0; opacity: 0.9; }
}

/* stack */
.ps-layer {
  opacity: 0;
  filter: drop-shadow(0 0 10px rgba(135, 92, 233, 0.55));
}

.ps.is-in .ps-layer {
  animation:
    ps-layer-in 0.8s calc(0.5s + (3 - var(--l)) * 0.12s) cubic-bezier(0.2, 1.3, 0.4, 1) both,
    ps-bob 4s calc(1.6s + var(--l) * 0.25s) ease-in-out infinite;
}

@keyframes ps-layer-in {
  from { opacity: 0; transform: translateY(-60px); }
  to { opacity: 1; transform: none; }
}

@keyframes ps-bob {
  0%, 100% { opacity: 1; transform: translateY(0); }
  50% { opacity: 1; transform: translateY(calc(var(--l) * 3px - 6px)); }
}

.ps.is-connected .ps-layer {
  animation: ps-bob-tight 1.8s ease-in-out infinite;
  animation-delay: calc(var(--l) * 0.1s);
  filter: drop-shadow(0 0 18px rgba(171, 170, 255, 0.95));
}

@keyframes ps-bob-tight {
  0%, 100% { opacity: 1; transform: translateY(calc(var(--l) * -10px)); }
  50% { opacity: 1; transform: translateY(calc(var(--l) * -12px - 4px)); }
}

.ps-core-icon {
  position: absolute;
  display: grid;
  place-items: center;
  color: #fff;
  filter: drop-shadow(0 0 10px rgba(255, 255, 255, 0.7));
  opacity: 0;
  transition: transform 0.6s cubic-bezier(0.2, 1, 0.3, 1);
}

.ps-core-icon svg { width: 82%; height: 82%; }

.ps.is-in .ps-core-icon {
  animation: ps-pop 0.6s 1.2s cubic-bezier(0.2, 1.6, 0.4, 1) forwards, ps-icon-bob 4s 1.6s ease-in-out infinite;
}

@keyframes ps-icon-bob {
  0%, 100% { opacity: 1; transform: translateY(-6%); }
  50% { opacity: 1; transform: translateY(-14%); }
}

.ps.is-connected .ps-core-icon { filter: drop-shadow(0 0 16px #fff); }

.ps-match {
  position: absolute;
  text-align: center;
  font-size: max(9px, calc(var(--su) * 14));
  font-weight: 600;
  letter-spacing: 0.02em;
  color: #e2e3ff;
  white-space: nowrap;
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.5s ease, transform 0.5s ease;
}

.ps.is-connected .ps-match { opacity: 1; transform: none; transition-delay: 0.45s; }

/* supplier record cards */
.ps-card {
  position: absolute;
  z-index: 2;
  opacity: 0;
  translate: 0 0;
  transition: translate 0.9s cubic-bezier(0.65, 0, 0.35, 1);
}

.ps.is-in .ps-card {
  animation:
    ps-card-in 0.9s calc(0.35s + var(--i) * 0.15s) cubic-bezier(0.16, 1, 0.3, 1) forwards,
    ps-card-float 6s calc(1.4s + var(--i) * 0.7s) ease-in-out infinite;
}

@keyframes ps-card-in {
  from { opacity: 0; filter: blur(6px); scale: 0.92; transform: translateX(-60px); }
  to { opacity: 1; filter: none; scale: 1; transform: none; }
}

@keyframes ps-card-float {
  0%, 100% { opacity: 1; transform: translateY(0); }
  50% { opacity: 1; transform: translateY(-5px); }
}

.ps-card__inner {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  gap: calc(var(--su) * 18);
  padding: 0 calc(var(--su) * 22) 0 calc(var(--su) * 26);
  border: 1px solid rgba(192, 194, 255, 0.38);
  border-radius: calc(var(--su) * 12);
  background:
    linear-gradient(180deg, rgba(41, 45, 88, 0.92), rgba(46, 48, 95, 0.92));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 10px 30px rgba(3, 4, 24, 0.45),
    0 0 18px rgba(135, 92, 233, 0.25);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transform-origin: left center;
  transition: transform 0.9s cubic-bezier(0.65, 0, 0.35, 1), border-color 0.6s ease, box-shadow 0.6s ease;
}

.ps-card--a .ps-card__inner { transform: perspective(900px) rotateY(-12deg) rotateZ(4deg); }
.ps-card--b .ps-card__inner { transform: perspective(900px) rotateY(-4deg) rotateZ(1deg); }
.ps-card--c .ps-card__inner { transform: perspective(900px) rotateY(-9deg) rotateZ(-1.6deg); }

.ps-card__icon {
  flex: none;
  width: calc(var(--su) * 34);
  height: calc(var(--su) * 34);
  color: #dcddff;
}

.ps-card__text { flex: 0 1 auto; }

.ps-card__name,
.ps-card__room {
  margin: 0;
  white-space: nowrap;
}

.ps-card__name {
  font-size: calc(var(--su) * 18);
  font-weight: 600;
  color: #fff;
  letter-spacing: -0.01em;
}

.ps-card__room {
  margin-top: calc(var(--su) * 6);
  font-size: calc(var(--su) * 16);
  color: #c9cae6;
}

.ps-card__supplier {
  flex: none;
  align-self: flex-start;
  margin-left: auto;
  margin-top: calc(var(--su) * 40);
  font-size: calc(var(--su) * 13.5);
  font-weight: 600;
  letter-spacing: 0.01em;
  color: #d2d3ff;
  transition: color 0.5s ease;
}

.ps-card--c .ps-card__supplier { margin-top: calc(var(--su) * 26); }

/* connected state: records straighten, align and lock onto the core */
.ps.is-connected .ps-card__inner {
  transform: none;
  border-color: rgba(208, 209, 255, 0.75);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 10px 30px rgba(3, 4, 24, 0.45),
    0 0 26px rgba(135, 92, 233, 0.6);
}

.ps.is-connected .ps-card--a { translate: calc(var(--su) * 40) 0; }
.ps.is-connected .ps-card--b { translate: calc(var(--su) * 40) 0; }
.ps.is-connected .ps-card--c { translate: calc(var(--su) * 10) 0; }
.ps.is-connected .ps-card__supplier { color: #fff; }
.ps.is-connected .ps-card__supplier::before { content: '✓ '; color: #b9f5d0; }

.ps.is-connected .ps-link__line { stroke-width: 3; }
.ps.is-connected .ps-link__glow { opacity: 0.8; }
.ps.is-connected .ps-link__flow { animation-duration: 1s; }

/* orbiting icons */
.ps-orb {
  position: absolute;
  display: grid;
  place-items: center;
  border: 1px solid #2D313E;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #2c305e, #2e305f);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 0 24px rgba(135, 92, 233, 0.25);
  color: #fff;
  opacity: 0;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

.ps-orb svg { width: 46%; height: 46%; }

.ps.is-in .ps-orb {
  animation:
    ps-pop 0.6s calc(1.1s + var(--i) * 0.15s) cubic-bezier(0.2, 1.6, 0.4, 1) forwards,
    ps-orb-float 5s calc(1.7s + var(--i) * 0.6s) ease-in-out infinite;
}

@keyframes ps-orb-float {
  0%, 100% { opacity: 1; transform: translate(0, 0); }
  33% { opacity: 1; transform: translate(3px, -6px); }
  66% { opacity: 1; transform: translate(-3px, 3px); }
}

.ps-orb:hover,
.ps.is-connected .ps-orb {
  border-color: rgba(208, 209, 255, 0.7);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 0 32px rgba(135, 92, 233, 0.7);
}

/* ---------------- Copy ---------------- */
.ps-copy {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: end;
  gap: calc(var(--u) * 40);
  padding: calc(var(--u) * 26) calc(var(--u) * 87) calc(var(--u) * 62) calc(var(--u) * 95);
}

.ps-copy > * {
  opacity: 0;
  transform: translateY(24px);
  transition: opacity 0.9s ease, transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
}

.ps.is-in .ps-copy__main { opacity: 1; transform: none; transition-delay: 0.5s; }
.ps.is-in .ps-actions { opacity: 1; transform: none; transition-delay: 0.75s; }

.ps-kicker {
  display: flex;
  align-items: center;
  gap: calc(var(--u) * 16);
  margin: 0;
  font-size: max(11px, calc(var(--u) * 18.5));
  font-weight: 500;
  letter-spacing: 0.01em;
  color: rgba(214, 214, 255, 0.8);
}

.ps-kicker__dash {
  width: calc(var(--u) * 42);
  min-width: 24px;
  height: max(3px, calc(var(--u) * 4));
  border-radius: 4px;
  background: linear-gradient(90deg, #6c71ff, #9c9eff);
  box-shadow: 0 0 10px rgba(108, 113, 255, 0.7);
}

.ps-title {
  margin: calc(var(--u) * 18) 0 0;
  font-family: 'Manrope', 'Inter', system-ui, sans-serif;
  font-size: max(28px, calc(var(--u) * 53));
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.02em;
  color: #fff;
}

.ps-title__fade,
.ps-title__accent {
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
}

.ps-title__fade {
  background-image: linear-gradient(90deg, #fff 0%, #fff 55%, #a3a4c2 100%);
}

.ps-title__accent {
  background-image: linear-gradient(90deg, rgba(214, 214, 255, 0.8), #8d8ff8, rgba(214, 214, 255, 0.8), #8d8ff8);
  background-size: 300% 100%;
  animation: ps-shimmer 6s ease-in-out infinite alternate;
}

@keyframes ps-shimmer {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}

.ps-body {
  max-width: calc(var(--u) * 720);
  margin: calc(var(--u) * 26) 0 0;
  font-size: max(14px, calc(var(--u) * 22));
  line-height: 1.55;
  color: #c4c5dc;
}

.ps-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--u) * 22);
}

.ps-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--u) * 12);
  min-width: calc(var(--u) * 298);
  height: max(46px, calc(var(--u) * 62));
  padding: 0 max(22px, calc(var(--u) * 32));
  border: 1px solid rgba(200, 201, 255, 0.55);
  border-radius: 999px;
  background: #6366F1;
  box-shadow: 0 0 calc(var(--u) * 30) rgba(135, 92, 233, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.3);
  font-size: max(14px, calc(var(--u) * 19.5));
  font-weight: 500;
  color: #fff;
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.3s cubic-bezier(0.2, 1, 0.3, 1), box-shadow 0.3s ease;
  animation: ps-btn-pulse 3s ease-in-out infinite;
}

.ps-btn::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 30%, rgba(255, 255, 255, 0.4) 50%, transparent 70%);
  transform: translateX(-120%);
  animation: ps-btn-shine 4.5s 1.5s ease-in-out infinite;
}

@keyframes ps-btn-shine {
  0% { transform: translateX(-120%); }
  35%, 100% { transform: translateX(120%); }
}

@keyframes ps-btn-pulse {
  0%, 100% { box-shadow: 0 0 calc(var(--u) * 22) rgba(135, 92, 233, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.3); }
  50% { box-shadow: 0 0 calc(var(--u) * 40) rgba(135, 92, 233, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.3); }
}

.ps-btn:hover { transform: translateY(-2px); }

.ps-btn__arrow {
  width: max(16px, calc(var(--u) * 21));
  height: max(16px, calc(var(--u) * 21));
  transition: transform 0.4s ease;
}

.ps-btn:hover .ps-btn__arrow { transform: translateX(4px); }
.ps.is-connected .ps-btn__arrow { transform: rotate(180deg); }
.ps.is-connected .ps-btn:hover .ps-btn__arrow { transform: rotate(180deg) translateX(4px); }

.ps-link-btn {
  padding: 0;
  border: 0;
  background: none;
  font-size: max(13px, calc(var(--u) * 18.5));
  font-weight: 500;
  color: #fff;
  text-decoration: underline;
  text-decoration-color: rgba(255, 255, 255, 0.7);
  text-underline-offset: 5px;
  cursor: pointer;
  transition: color 0.25s ease, text-decoration-color 0.25s ease;
}

.ps-link-btn:hover { color: rgba(214, 214, 255, 0.8); text-decoration-color: rgba(214, 214, 255, 0.8); }

/* ---------------- Small screens ---------------- */
@container ps (max-width: 760px) {
  .ps-visual { aspect-ratio: 1 / 0.56; }

  .ps-stage {
    --su: calc(100cqw / 890);
    inset: auto;
    left: -13.5%;
    top: 0;
    width: 153.4%;
    aspect-ratio: 1365 / 480;
  }

  .ps-copy {
    grid-template-columns: 1fr;
    gap: 24px;
    padding: 8px 20px 28px;
  }

  .ps-kicker { gap: 10px; font-size: 11px; }
  .ps-title { margin-top: 12px; font-size: clamp(26px, 7.4vw, 40px); }
  .ps-body { max-width: none; margin-top: 14px; font-size: 15px; }
  .ps-actions { align-items: flex-start; gap: 14px; }
  .ps-btn { min-width: 0; font-size: 15px; }
  .ps-link-btn { font-size: 14px; }
}

@media (prefers-reduced-motion: reduce) {
  .ps-packet,
  .ps-link__flow { display: none; }
}
`;

if (typeof document !== 'undefined' && !document.getElementById('style-ProblemSection')) {
  const tag = document.createElement('style');
  tag.id = 'style-ProblemSection';
  tag.textContent = PROBLEM_SECTION_CSS;
  document.head.appendChild(tag);
}
