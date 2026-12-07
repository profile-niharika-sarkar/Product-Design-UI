import React, { useEffect, useRef, useState } from 'react';
import { BedDouble, Building2, Database, Layers, Share2, SlidersHorizontal } from 'lucide-react';

/* Design space: 1672 wide; the flow band covers design y 330 → 800. */
const W = 1672;
const VY = 330;
const VH = 470;
const pct = (x: number, y: number): React.CSSProperties => ({
  left: `${(x / W) * 100}%`,
  top: `${((y - VY) / VH) * 100}%`,
});

const STAGES = [
  { label: ['Supplier', 'Data'], Icon: Database, x: 226, y: 518, ly: 620, desc: 'Ingest content from every connected supplier feed.' },
  { label: ['Content', 'Normalization'], Icon: SlidersHorizontal, x: 476, y: 511, ly: 610, desc: 'Standardise names, addresses, amenities and formats.' },
  { label: ['Hotel', 'Mapping'], Icon: Building2, x: 722, y: 528, ly: 629, desc: 'Resolve duplicate listings into one hotel identity.' },
  { label: ['Room', 'Mapping'], Icon: BedDouble, x: 967, y: 511, ly: 610, desc: 'Match room types across suppliers with precision.' },
  { label: ['Structured', 'Content'], Icon: Layers, x: 1210, y: 511, ly: 608, desc: 'Deliver clean, enriched and consistent content.' },
  { label: ['Travel', 'Distribution'], Icon: Share2, x: 1460, y: 524, ly: 626, desc: 'Power every channel with connected inventory.' },
];

const DOTS: [number, number][] = [[349, 539], [599, 521], [845, 561], [1089, 517], [1333, 544]];

// Smooth Catmull-Rom spline through the tiles and dots
const FLOW_POINTS: [number, number][] = [
  [-40, 532], [100, 524], [226, 518], [349, 539], [476, 511], [599, 521], [722, 534],
  [845, 561], [967, 515], [1089, 517], [1210, 526], [1333, 544], [1460, 524], [1580, 532], [1712, 540],
];

const spline = (pts: [number, number][]) => {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
};

const FLOW_PATH = spline(FLOW_POINTS);
const CYCLE = 6; // seconds for one pulse to travel the whole flow

export const PlatformFlow: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className={`pf${inView ? ' is-in' : ''}`}
      aria-labelledby="pf-heading"
      style={{ ['--cycle' as string]: `${CYCLE}s` }}
    >
      {/* ambient ribbons + corner arcs */}
      <svg className="pf-bg" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="pf-ribbon" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#3f3fe0" stopOpacity="0.05" />
            <stop offset="0.5" stopColor="#875ce9" stopOpacity="0.28" />
            <stop offset="1" stopColor="#875ce9" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="pf-edge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0" />
            <stop offset="0.5" stopColor="#c8c8ff" stopOpacity="0.9" />
            <stop offset="1" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pf-arc" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#875ce9" stopOpacity="0" />
            <stop offset="0.55" stopColor="#a7a5ff" stopOpacity="1" />
            <stop offset="1" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0.1" />
          </linearGradient>
          <filter id="pf-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
          <filter id="pf-haze" x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
        </defs>

        <g className="pf-ribbon pf-ribbon--a">
          <path
            d="M -50 560 C 300 470 650 640 1000 520 C 1220 440 1350 330 1480 330 C 1580 330 1650 380 1720 420 L 1720 600 C 1500 560 1300 600 1100 690 C 900 780 650 740 450 690 C 250 640 80 610 -50 640 Z"
            fill="url(#pf-ribbon)"
            filter="url(#pf-haze)"
          />
        </g>
        <g className="pf-ribbon pf-ribbon--b">
          <path d="M 1000 520 C 1220 440 1350 330 1480 330 C 1580 330 1650 380 1720 420" stroke="url(#pf-edge)" strokeWidth="2" fill="none" opacity="0.55" />
          <path d="M 450 690 C 600 735 750 760 900 735 C 1000 718 1060 700 1100 690" stroke="url(#pf-edge)" strokeWidth="2.5" fill="none" opacity="0.9" />
          <path d="M 450 690 C 600 735 750 760 900 735 C 1000 718 1060 700 1100 690" stroke="#9b9cff" strokeWidth="10" fill="none" opacity="0.35" filter="url(#pf-soft)" />
        </g>

        <path d="M -20 230 Q 110 60 340 -20" stroke="url(#pf-arc)" strokeWidth="11" fill="none" filter="url(#pf-soft)" className="pf-arc-glow" />
        <path d="M -20 230 Q 110 60 340 -20" stroke="url(#pf-arc)" strokeWidth="2.5" fill="none" />
        <path d="M -20 230 Q 110 60 340 -20" className="pf-comet" pathLength={1} />
        <path d="M 1240 960 Q 1500 880 1690 700" stroke="url(#pf-arc)" strokeWidth="11" fill="none" filter="url(#pf-soft)" className="pf-arc-glow" />
        <path d="M 1240 960 Q 1500 880 1690 700" stroke="url(#pf-arc)" strokeWidth="2.5" fill="none" />
        <path d="M 1240 960 Q 1500 880 1690 700" className="pf-comet pf-comet--b" pathLength={1} />
      </svg>

      <div className="pf-wrap">
        <header className="pf-head">
          <p className="pf-kicker pf-reveal" style={{ ['--d' as string]: '0s' }}>
            <span className="pf-kicker__line" />
            THE PLATFORM ARCHITECTURE
            <span className="pf-kicker__line" />
          </p>
          <h2 id="pf-heading" className="pf-title">
            <span className="pf-title__line pf-reveal" style={{ ['--d' as string]: '0.12s' }}>From Fragmented Data to</span>
            <span className="pf-title__line pf-reveal" style={{ ['--d' as string]: '0.24s' }}>
              Connected <span className="pf-accent">Intelligence.</span>
            </span>
          </h2>
          <p className="pf-sub pf-reveal" style={{ ['--d' as string]: '0.36s' }}>
            One intelligent flow. Six connected stages.
          </p>
        </header>

        <div className="pf-flow">
          <svg className="pf-line" viewBox={`0 ${VY} ${W} ${VH}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="pf-line-grad" x1="0" x2="1">
                <stop offset="0" stopColor="#875ce9" stopOpacity="0.2" />
                <stop offset="0.15" stopColor="#9b9cff" />
                <stop offset="0.85" stopColor="#9b9cff" />
                <stop offset="1" stopColor="#875ce9" stopOpacity="0.2" />
              </linearGradient>
              <radialGradient id="pf-dot">
                <stop offset="0" stopColor="#fff" />
                <stop offset="0.35" stopColor="#e8e8ff" stopOpacity="0.95" />
                <stop offset="1" stopColor="#875ce9" stopOpacity="0" />
              </radialGradient>
              <filter id="pf-line-blur" x="-5%" y="-50%" width="110%" height="200%">
                <feGaussianBlur stdDeviation="6" />
              </filter>
            </defs>
            <path className="pf-line__glow" d={FLOW_PATH} filter="url(#pf-line-blur)" pathLength={1} />
            <path className="pf-line__main" d={FLOW_PATH} pathLength={1} />
            <path className="pf-line__pulse" d={FLOW_PATH} pathLength={1} />
            {DOTS.map(([x, y], i) => (
              <g key={i} className="pf-dot" style={{ ['--i' as string]: i }}>
                <circle cx={x} cy={y} r="16" fill="url(#pf-dot)" className="pf-dot__halo" />
                <circle cx={x} cy={y} r="5.5" fill="#fff" />
              </g>
            ))}
            <circle r="9" fill="url(#pf-dot)" className="pf-runner">
              <animateMotion dur={`${CYCLE}s`} repeatCount="indefinite" path={FLOW_PATH} />
            </circle>
          </svg>

          <ol className="pf-stages">
            {STAGES.map(({ label, Icon, x, y, ly, desc }, i) => (
              <li
                key={label.join(' ')}
                className="pf-stage"
                style={{
                  ...pct(x, y),
                  ['--i' as string]: i,
                  ['--ly' as string]: ly - y,
                  ['--sync' as string]: `${((x + 40) / (W + 80)) * CYCLE}s`,
                }}
                tabIndex={0}
                aria-describedby={`pf-tip-${i}`}
              >
                <span className="pf-tile">
                  <Icon className="pf-tile__icon" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <span className="pf-label">
                  {label[0]}{' '}
                  <br />
                  {label[1]}
                </span>
                <span className="pf-tip" role="tooltip" id={`pf-tip-${i}`}>{desc}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Component styles (merged from PlatformFlow.css)                           */
/* ------------------------------------------------------------------ */
const PLATFORM_FLOW_CSS = `
/* =====================================================================
   Scene 04 — The Platform Architecture
   --u = one design pixel (design is 1672 wide).
   ===================================================================== */

.pf {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(ellipse 35% 45% at 100% 10%, rgba(99, 102, 241, 0.22), transparent 70%),
    radial-gradient(ellipse 50% 40% at 50% 60%, rgba(99, 102, 241, 0.25), transparent 70%),
    #040515;
  font-family: 'Inter', system-ui, sans-serif;
  color: #fff;
}

.pf-wrap {
  --u: calc(100cqw / 1672);
  position: relative;
  z-index: 1;
  max-width: var(--page-max, 1280px);
  margin: 0 auto;
  container-type: inline-size;
  container-name: pf;
  padding-bottom: calc(min(100vw, 1280px) / 1672 * 140);
}

/* ---------------- Background ---------------- */
.pf-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

.pf-bg * { transform-box: fill-box; transform-origin: center; }

.pf-ribbon--a { animation: pf-drift 12s ease-in-out infinite alternate; }
.pf-ribbon--b { animation: pf-drift 15s ease-in-out infinite alternate-reverse; }

@keyframes pf-drift {
  from { transform: translate(-20px, 6px) scaleY(0.96); }
  to { transform: translate(20px, -8px) scaleY(1.04); }
}

.pf-arc-glow { animation: pf-breathe 5s ease-in-out infinite; }

@keyframes pf-breathe {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.95; }
}

.pf-comet {
  fill: none;
  stroke: #fff;
  stroke-width: 3.5;
  stroke-linecap: round;
  stroke-dasharray: 0.12 0.88;
  animation: pf-run 4.6s linear infinite;
}

.pf-comet--b { animation-delay: -2.3s; animation-duration: 5.4s; }

@keyframes pf-run {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: -0.12; }
}

/* ---------------- Heading ---------------- */
.pf-head {
  padding-top: calc(var(--u) * 74);
  text-align: center;
}

.pf-reveal {
  opacity: 0;
  transform: translateY(24px);
  filter: blur(6px);
  transition: opacity 0.9s var(--d) ease, transform 0.9s var(--d) cubic-bezier(0.16, 1, 0.3, 1), filter 0.9s var(--d) ease;
}

.pf.is-in .pf-reveal { opacity: 1; transform: none; filter: none; }

.pf-kicker {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--u) * 20);
  margin: 0;
  font-size: max(11px, calc(var(--u) * 21));
  font-weight: 600;
  letter-spacing: 0.01em;
  color: rgba(214, 214, 255, 0.8);
}

.pf-kicker__line {
  width: max(24px, calc(var(--u) * 46));
  height: 2.5px;
  border-radius: 2px;
  background: #8f8cff;
  box-shadow: 0 0 8px rgba(143, 140, 255, 0.7);
}

.pf-title {
  margin: calc(var(--u) * 28) 0 0;
  font-family: 'Manrope', 'Inter', system-ui, sans-serif;
  font-size: max(26px, calc(var(--u) * 63));
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.02em;
}

.pf-title__line { display: block; }

.pf-accent {
  background: linear-gradient(90deg, #8d8ff8, rgba(214, 214, 255, 0.8), #d4d6ff, #8d8ff8);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: pf-shimmer 6s ease-in-out infinite alternate;
}

@keyframes pf-shimmer {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}

.pf-sub {
  margin: calc(var(--u) * 34) 0 0;
  font-size: max(14px, calc(var(--u) * 25));
  color: #c4c5dc;
}

/* ---------------- Flow ---------------- */
.pf-flow {
  position: relative;
  margin-top: calc(var(--u) * 0);
  aspect-ratio: 1672 / 470;
}

.pf-line {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.pf-line * { transform-box: fill-box; transform-origin: center; }

.pf-line__glow,
.pf-line__main,
.pf-line__pulse {
  fill: none;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
}

.pf-line__glow { stroke: #875ce9; stroke-width: 12; opacity: 0.55; }
.pf-line__main { stroke: url(#pf-line-grad); stroke-width: 3.5; }

.pf-line__pulse {
  stroke: #fff;
  stroke-width: 4;
  stroke-dasharray: 0.07 0.93;
  opacity: 0;
}

.pf.is-in .pf-line__glow,
.pf.is-in .pf-line__main {
  animation: pf-draw 2s 0.5s cubic-bezier(0.65, 0, 0.35, 1) forwards;
}

.pf.is-in .pf-line__pulse {
  opacity: 0.9;
  animation: pf-pulse var(--cycle) linear infinite;
}

@keyframes pf-draw { to { stroke-dashoffset: 0; } }

@keyframes pf-pulse {
  from { stroke-dashoffset: 1.07; }
  to { stroke-dashoffset: 0; }
}

.pf-dot { opacity: 0; }
.pf.is-in .pf-dot { animation: pf-pop 0.5s calc(1s + var(--i) * 0.25s) cubic-bezier(0.2, 1.6, 0.4, 1) forwards; }
.pf-dot__halo { animation: pf-halo 2.2s ease-in-out infinite; animation-delay: calc(var(--i) * 0.3s); }

@keyframes pf-pop { from { opacity: 0; transform: scale(0); } to { opacity: 1; transform: scale(1); } }

@keyframes pf-halo {
  0%, 100% { transform: scale(0.8); opacity: 0.6; }
  50% { transform: scale(1.3); opacity: 1; }
}

.pf-runner { opacity: 0; }
.pf.is-in .pf-runner { opacity: 1; transition: opacity 0.6s 2.4s; }

/* stages */
.pf-stages {
  position: absolute;
  inset: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pf-stage {
  position: absolute;
  width: 0;
  height: 0;
  outline: none;
}

.pf-tile {
  position: absolute;
  left: 0;
  top: 0;
  display: grid;
  place-items: center;
  width: calc(var(--u) * 112);
  height: calc(var(--u) * 110);
  border: 1.5px solid rgba(214, 214, 255, 0.48);
  border-radius: calc(var(--u) * 24);
  background:
    radial-gradient(ellipse 80% 55% at 50% 100%, rgba(99, 102, 241, 0.35), transparent 70%),
    linear-gradient(160deg, #292d58, #2e305f);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.25),
    inset 0 -2px 10px rgba(164, 140, 255, 0.45),
    0 0 calc(var(--u) * 30) rgba(135, 92, 233, 0.5),
    0 14px 30px rgba(3, 4, 24, 0.5);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.6);
  transition: transform 0.4s cubic-bezier(0.2, 1, 0.3, 1), box-shadow 0.4s ease, border-color 0.4s ease;
}

.pf.is-in .pf-tile {
  animation:
    pf-tile-in 0.8s calc(0.7s + var(--i) * 0.22s) cubic-bezier(0.2, 1.4, 0.4, 1) forwards,
    pf-tile-lit var(--cycle) calc(2.5s + var(--sync)) ease-in-out infinite;
}

@keyframes pf-tile-in {
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}

/* lights up as the pulse passes through */
@keyframes pf-tile-lit {
  0%, 18%, 100% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
    border-color: rgba(206, 204, 255, 0.6);
  }
  6% {
    opacity: 1;
    transform: translate(-50%, -54%) scale(1.07);
    border-color: rgba(255, 255, 255, 0.95);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.35),
      inset 0 -2px 14px rgba(182, 160, 255, 0.7),
      0 0 calc(var(--u) * 60) rgba(135, 92, 233, 0.95),
      0 14px 30px rgba(3, 4, 24, 0.5);
  }
}

.pf-tile__icon {
  width: calc(var(--u) * 54);
  height: calc(var(--u) * 54);
  color: #fff;
  filter: drop-shadow(0 0 6px rgba(255, 255, 255, 0.45));
}

.pf-stage:hover .pf-tile,
.pf-stage:focus-visible .pf-tile {
  animation-play-state: paused;
  transform: translate(-50%, -56%) scale(1.1);
  border-color: #fff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.35),
    inset 0 -2px 14px rgba(182, 160, 255, 0.7),
    0 0 calc(var(--u) * 64) rgba(135, 92, 233, 1);
}

.pf-label {
  position: absolute;
  left: 0;
  top: calc(var(--u) * (var(--ly) - 24));
  transform: translateX(-50%);
  font-size: max(11px, calc(var(--u) * 20));
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  white-space: nowrap;
  color: #f1f1ff;
  opacity: 0;
  transition: color 0.3s ease, opacity 0.6s ease, top 0.6s ease;
}

.pf.is-in .pf-label {
  opacity: 1;
  transition-delay: calc(1s + var(--i) * 0.22s), calc(1s + var(--i) * 0.22s), 0s;
}

.pf-stage:hover .pf-label { color: #c6c4ff; }

.pf-tip {
  position: absolute;
  left: 0;
  top: calc(var(--u) * (var(--ly) + 32));
  width: max-content;
  max-width: calc(var(--u) * 230);
  padding: 8px 12px;
  border: 1px solid #2D313E;
  border-radius: 10px;
  background: rgba(16, 18, 58, 0.9);
  backdrop-filter: blur(10px);
  font-size: max(11px, calc(var(--u) * 15));
  line-height: 1.4;
  text-align: center;
  color: rgba(214, 214, 255, 0.8);
  opacity: 0;
  transform: translate(-50%, 8px);
  pointer-events: none;
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.pf-stage:hover .pf-tip,
.pf-stage:focus-visible .pf-tip { opacity: 1; transform: translate(-50%, 0); }

/* ---------------- Small screens: vertical timeline ---------------- */
@keyframes pf-rail {
  from { transform: translateY(-40px); }
  to { transform: translateY(560px); }
}

@keyframes pf-tile-in-m { to { opacity: 1; transform: scale(1); } }

@keyframes pf-tile-lit-m {
  0%, 18%, 100% { opacity: 1; transform: scale(1); }
  6% { opacity: 1; transform: scale(1.08); }
}

@container pf (max-width: 760px) {
  .pf-head { padding: 56px 20px 0; }
  .pf-kicker { font-size: 11px; gap: 10px; }
  .pf-title { margin-top: 14px; font-size: clamp(26px, 7.4vw, 40px); }
  .pf-sub { margin-top: 14px; font-size: 15px; }

  .pf-flow {
    aspect-ratio: auto;
    margin: 32px 20px 0;
    padding-bottom: 56px;
  }

  .pf-line { display: none; }

  .pf-stages {
    position: relative;
    display: grid;
    gap: 22px;
  }

  /* vertical rail with a travelling pulse */
  .pf-stages::before,
  .pf-stages::after {
    content: '';
    position: absolute;
    left: 31px;
    top: 10px;
    bottom: 10px;
    width: 3px;
    border-radius: 3px;
    background: linear-gradient(180deg, transparent, #9b9cff 10%, #9b9cff 90%, transparent);
    box-shadow: 0 0 12px rgba(135, 92, 233, 0.8);
  }

  .pf-stages::after {
    background: linear-gradient(180deg, transparent, #fff, transparent);
    height: 70px;
    bottom: auto;
    animation: pf-rail 3.6s linear infinite;
  }


  .pf-stage {
    position: relative;
    left: auto !important;
    top: auto !important;
    width: auto;
    height: 64px;
    display: flex;
    align-items: center;
    gap: 18px;
  }

  .pf-tile {
    position: relative;
    flex: none;
    width: 64px;
    height: 64px;
    border-radius: 16px;
    transform: scale(0.6);
  }

  .pf.is-in .pf-tile {
    animation:
      pf-tile-in-m 0.8s calc(0.7s + var(--i) * 0.22s) cubic-bezier(0.2, 1.4, 0.4, 1) forwards,
      pf-tile-lit-m var(--cycle) calc(2.5s + var(--i) * 0.6s) ease-in-out infinite;
  }

  .pf-stage:hover .pf-tile { transform: scale(1.08); }
  .pf-tile__icon { width: 30px; height: 30px; }

  .pf-label {
    position: static;
    transform: none;
    font-size: 16px;
    text-align: left;
  }

  .pf-label br { display: none; }
  .pf-tip { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .pf-runner, .pf-line__pulse, .pf-comet, .pf-stages::after { display: none; }
}
`;

if (typeof document !== 'undefined' && !document.getElementById('style-PlatformFlow')) {
  const tag = document.createElement('style');
  tag.id = 'style-PlatformFlow';
  tag.textContent = PLATFORM_FLOW_CSS;
  document.head.appendChild(tag);
}
