import React, { useEffect, useRef, useState } from 'react';
import { BedDouble, Building2, Database, Layers } from 'lucide-react';

/* X-shaped distribution glyph (hub with four spokes), matching the design */
const DistributionIcon: React.FC<React.SVGProps<SVGSVGElement> & { strokeWidth?: number }> = ({ strokeWidth = 1.7, ...props }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" {...props}>
    <path d="M6.3 6.3l3.6 3.6M17.7 6.3l-3.6 3.6M6.3 17.7l3.6-3.6M17.7 17.7l-3.6-3.6" />
    <circle cx="12" cy="12" r="2.6" />
    <circle cx="4.6" cy="4.6" r="2.4" />
    <circle cx="19.4" cy="4.6" r="2.4" />
    <circle cx="4.6" cy="19.4" r="2.4" />
    <circle cx="19.4" cy="19.4" r="2.4" />
  </svg>
);

/* Design space: 1672 wide. The visual band covers design y 330 → 850. */
const W = 1672;
const VY = 330;
const VH = 520;
const pos = (x: number, y: number, w: number, h: number): React.CSSProperties => ({
  left: `${(x / W) * 100}%`,
  top: `${((y - VY) / VH) * 100}%`,
  width: `${(w / W) * 100}%`,
  height: `${(h / VH) * 100}%`,
});

const NODES = [
  { id: 'supplier', label: ['Supplier Data'], Icon: Database, side: 'in', box: [230, 380, 272, 98], tilt: 'l1',
    d: 'M 505 437 C 590 437 600 525 678 527' },
  { id: 'hotel', label: ['Hotel', 'Identity'], Icon: Building2, side: 'in', box: [225, 570, 281, 98], tilt: 'l2',
    d: 'M 509 622 C 590 622 600 537 678 535' },
  { id: 'room', label: ['Room', 'Content'], Icon: BedDouble, side: 'out', box: [1173, 382, 262, 96], tilt: 'r1',
    d: 'M 997 527 C 1075 525 1085 437 1170 437' },
  { id: 'distribution', label: ['Structured', 'Distribution'], Icon: DistributionIcon, side: 'out', box: [1168, 572, 285, 98], tilt: 'r2',
    d: 'M 997 535 C 1075 537 1085 622 1163 622' },
] as const;

const HEX = '838,378 997,450 997,640 838,712 679,640 679,450';
const HEX_INNER = '838,393 983,459 983,631 838,697 693,631 693,459';

export const IntelligenceEngine: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [active, setActive] = useState<string | null>(null);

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
      className={`ic${inView ? ' is-in' : ''}${active ? ' has-active' : ''}`}
      aria-labelledby="intelligence-heading"
    >
      {/* glowing corner arcs */}
      <svg className="ic-arcs" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ic-arc-a" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#875ce9" stopOpacity="0" />
            <stop offset="0.6" stopColor="#875ce9" stopOpacity="0.9" />
            <stop offset="1" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="ic-arc-b" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0.15" />
            <stop offset="0.45" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="1" />
            <stop offset="1" stopColor="#875ce9" stopOpacity="0" />
          </linearGradient>
          <filter id="ic-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <circle className="ic-arcs__ring" cx="836" cy="560" r="760" />
        <circle className="ic-arcs__ring" cx="836" cy="560" r="620" />
        <path d="M -20 262 Q 80 70 300 -20" stroke="url(#ic-arc-a)" strokeWidth="10" filter="url(#ic-soft)" className="ic-arc-glow" />
        <path d="M -20 262 Q 80 70 300 -20" stroke="url(#ic-arc-a)" strokeWidth="2.5" />
        <path d="M -20 262 Q 80 70 300 -20" className="ic-comet" pathLength={1} />
        <path d="M 1380 960 Q 1560 880 1690 690" stroke="url(#ic-arc-b)" strokeWidth="10" filter="url(#ic-soft)" className="ic-arc-glow" />
        <path d="M 1380 960 Q 1560 880 1690 690" stroke="url(#ic-arc-b)" strokeWidth="2.5" />
        <path d="M 1380 960 Q 1560 880 1690 690" className="ic-comet ic-comet--b" pathLength={1} />
      </svg>

      <div className="ic-wrap">
        {/* ---------------- Heading ---------------- */}
        <header className="ic-head">
          <p className="ic-kicker ic-reveal" style={{ ['--d' as string]: '0s' }}>
            <span className="ic-kicker__line" />
            THE INTELLIGENCE CORE
            <span className="ic-kicker__line" />
          </p>
          <h2 id="intelligence-heading" className="ic-title">
            <span className="ic-title__line ic-reveal" style={{ ['--d' as string]: '0.12s' }}>
              <span className="ic-muted">One</span> Intelligence Layer.
            </span>
            <span className="ic-title__line ic-reveal" style={{ ['--d' as string]: '0.24s' }}>
              <span className="ic-muted">Connected</span> Accommodation <span className="ic-accent">Content.</span>
            </span>
          </h2>
          <p className="ic-sub ic-reveal" style={{ ['--d' as string]: '0.36s' }}>
            Different records resolve into structured travel content.
          </p>
        </header>

        {/* ---------------- Visual ---------------- */}
        <div className="ic-visual">
          {/* connectors (desktop) */}
          <svg className="ic-links" viewBox={`0 ${VY} ${W} ${VH}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <radialGradient id="ic-dot">
                <stop offset="0" stopColor="#fff" />
                <stop offset="0.4" stopColor="#dcdcff" stopOpacity="0.9" />
                <stop offset="1" stopColor="#875ce9" stopOpacity="0" />
              </radialGradient>
              <filter id="ic-blur" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            {NODES.map((n, i) => {
              const start = n.side === 'in' ? n.d.split(' ').slice(1, 3) : n.d.split(' ').slice(-2);
              return (
                <g key={n.id} className={`ic-link${active === n.id ? ' is-active' : ''}`} style={{ ['--i' as string]: i }}>
                  <path className="ic-link__glow" d={n.d} filter="url(#ic-blur)" />
                  <path className="ic-link__line" d={n.d} pathLength={1} />
                  <circle className="ic-link__end" cx={start[0]} cy={start[1]} r="6" />
                  <circle r="5.5" fill="url(#ic-dot)" className="ic-packet">
                    <animateMotion dur="2.4s" begin={`${i * 0.55}s`} repeatCount="indefinite" path={n.d} />
                  </circle>
                </g>
              );
            })}
          </svg>

          {/* core */}
          <div className="ic-core" style={pos(540, 370, 596, 440)}>
            <svg className="ic-core__svg" viewBox="540 370 596 440" aria-hidden="true">
              <defs>
                <linearGradient id="ic-hex-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#343970" stopOpacity="0.92" />
                  <stop offset="0.55" stopColor="#2e305f" stopOpacity="0.95" />
                  <stop offset="1" stopColor="#3f4599" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="ic-hex-inner" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#b4b5ff" stopOpacity="0.25" />
                  <stop offset="0.5" stopColor="#1e229c" stopOpacity="0.1" />
                  <stop offset="1" stopColor="#c7c6ff" stopOpacity="0.45" />
                </linearGradient>
                <radialGradient id="ic-beam">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
                  <stop offset="0.3" stopColor="#a7a5ff" stopOpacity="0.7" />
                  <stop offset="1" stopColor="#875ce9" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="ic-aura">
                  <stop offset="0" stopColor="#875ce9" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#3028d9" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="ic-scan" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#e8e8ff" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <clipPath id="ic-hex-clip">
                  <polygon points={HEX} />
                </clipPath>
                <filter id="ic-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="9" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <ellipse className="ic-aura" cx="838" cy="545" rx="290" ry="250" fill="url(#ic-aura)" />

              {/* platform rings */}
              <g className="ic-platform">
                <ellipse cx="838" cy="748" rx="290" ry="54" className="ic-ring ic-ring--outer" />
                <ellipse cx="838" cy="746" rx="186" ry="27" className="ic-ring ic-ring--main" filter="url(#ic-glow)" />
                <ellipse cx="838" cy="748" rx="120" ry="15" fill="url(#ic-beam)" className="ic-ring-core" />
                <ellipse cx="838" cy="748" rx="240" ry="40" className="ic-ring ic-ring--pulse" />
              </g>

              <g className="ic-hexes">
                {/* stacked layers under the core */}
                <polygon points={HEX} className="ic-hex-layer" transform="translate(0 44)" />
                <polygon points={HEX} className="ic-hex-layer" transform="translate(0 22)" />
                <ellipse cx="838" cy="712" rx="110" ry="34" fill="url(#ic-beam)" className="ic-hex-beam" />

                <polygon points={HEX} className="ic-hex" fill="url(#ic-hex-fill)" filter="url(#ic-glow)" />
                <polygon points={HEX_INNER} className="ic-hex-inner" fill="url(#ic-hex-inner)" />
                <g clipPath="url(#ic-hex-clip)">
                  <rect className="ic-hex-scan" x="670" y="330" width="340" height="60" fill="url(#ic-scan)" />
                </g>
                <polygon points={HEX} className="ic-hex-run" pathLength={1} />
              </g>
            </svg>

            <div className="ic-core__label">
              <Layers className="ic-core__icon" strokeWidth={1.6} aria-hidden="true" />
              <span>
                Vervotech
                <br />
                Intelligence
              </span>
            </div>
          </div>

          {/* nodes */}
          {NODES.map((n, i) => {
            const [x, y, w, h] = n.box;
            return (
              <div
                key={n.id}
                className={`ic-node ic-node--${n.side} ic-node--${n.tilt}${active === n.id ? ' is-active' : ''}`}
                style={{ ...pos(x, y, w, h), ['--i' as string]: i }}
                onMouseEnter={() => setActive(n.id)}
                onMouseLeave={() => setActive(null)}
              >
                <div className="ic-node__inner">
                  <n.Icon className="ic-node__icon" strokeWidth={1.7} aria-hidden="true" />
                  <span className="ic-node__label">
                    {n.label.map((l, k) => (
                      <React.Fragment key={k}>
                        {k > 0 && <br />}
                        {l}
                      </React.Fragment>
                    ))}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Component styles (merged from IntelligenceEngine.css)                           */
/* ------------------------------------------------------------------ */
const INTELLIGENCE_ENGINE_CSS = `
/* =====================================================================
   Scene 03 — The Intelligence Core
   --u = one design pixel (design is 1672 wide).
   ===================================================================== */

.ic {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(ellipse 30% 40% at 0% 45%, rgba(99, 102, 241, 0.28), transparent 70%),
    radial-gradient(ellipse 30% 40% at 100% 60%, rgba(99, 102, 241, 0.22), transparent 70%),
    radial-gradient(ellipse 45% 45% at 50% 60%, rgba(99, 102, 241, 0.25), transparent 70%),
    #040515;
  font-family: 'Inter', system-ui, sans-serif;
  color: #fff;
}

.ic-wrap {
  --u: calc(100cqw / 1672);
  position: relative;
  z-index: 1;
  max-width: var(--page-max, 1280px);
  margin: 0 auto;
  container-type: inline-size;
  container-name: ic;
  padding-bottom: calc(min(100vw, 1280px) / 1672 * 90);
}

/* corner arcs */
.ic-arcs {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
  fill: none;
}

.ic-arcs path { fill: none; stroke-linecap: round; }

.ic-arcs__ring {
  fill: none;
  stroke: rgba(214, 214, 255, 0.048);
  stroke-width: 1.2;
}

.ic-arc-glow { opacity: 0.8; animation: ic-breathe 5s ease-in-out infinite; }

@keyframes ic-breathe {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.95; }
}

.ic-comet {
  stroke: #fff;
  stroke-width: 3.5;
  stroke-dasharray: 0.12 0.88;
  animation: ic-run 4.5s linear infinite;
}

.ic-comet--b { animation-delay: -2.2s; animation-duration: 5.2s; }

@keyframes ic-run {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: -0.12; }
}

/* ---------------- Heading ---------------- */
.ic-head {
  padding-top: calc(var(--u) * 66);
  text-align: center;
}

.ic-reveal {
  opacity: 0;
  transform: translateY(24px);
  filter: blur(6px);
  transition: opacity 0.9s var(--d) ease, transform 0.9s var(--d) cubic-bezier(0.16, 1, 0.3, 1), filter 0.9s var(--d) ease;
}

.ic.is-in .ic-reveal { opacity: 1; transform: none; filter: none; }

.ic-kicker {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--u) * 20);
  margin: 0;
  font-size: max(11px, calc(var(--u) * 21));
  font-weight: 500;
  letter-spacing: 0.02em;
  color: rgba(214, 214, 255, 0.8);
}

.ic-kicker__line {
  width: max(24px, calc(var(--u) * 50));
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, #7b7eff);
}

.ic-kicker__line:last-child { background: linear-gradient(90deg, #7b7eff, transparent); }

.ic-title {
  margin: calc(var(--u) * 22) 0 0;
  font-family: 'Manrope', 'Inter', system-ui, sans-serif;
  font-size: max(26px, calc(var(--u) * 57));
  font-weight: 700;
  line-height: 1.07;
  letter-spacing: -0.015em;
}

.ic-title__line { display: block; }

.ic-muted {
  background: linear-gradient(90deg, #a2a3c6, #d6d7ef);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.ic-accent {
  background: linear-gradient(90deg, rgba(214, 214, 255, 0.8), #8d8ff8, rgba(214, 214, 255, 0.8));
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ic-shimmer 6s ease-in-out infinite alternate;
}

@keyframes ic-shimmer {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}

.ic-sub {
  margin: calc(var(--u) * 24) 0 0;
  font-size: max(14px, calc(var(--u) * 22));
  color: #d1d2ea;
}

/* ---------------- Visual ---------------- */
.ic-visual {
  position: relative;
  margin-top: calc(var(--u) * 32);
  aspect-ratio: 1672 / 520;
}

.ic-links {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.ic-links * { transform-box: fill-box; transform-origin: center; }

.ic-link__glow {
  fill: none;
  stroke: #875ce9;
  stroke-width: 7;
  opacity: 0;
  transition: opacity 0.4s ease;
}

.ic-link__line {
  fill: none;
  stroke: #9c9dff;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke 0.3s ease, stroke-width 0.3s ease;
}

.ic-link__end {
  fill: #ebebff;
  filter: drop-shadow(0 0 6px #9b9cff);
  opacity: 0;
}

.ic-packet { opacity: 0; transition: opacity 0.6s 2s; }

.ic.is-in .ic-link__glow { opacity: 0.4; transition-delay: calc(1.3s + var(--i) * 0.12s); }
.ic.is-in .ic-link__line { animation: ic-draw 1s calc(0.9s + var(--i) * 0.12s) cubic-bezier(0.65, 0, 0.35, 1) forwards; }
.ic.is-in .ic-link__end { animation: ic-pop 0.5s calc(1.5s + var(--i) * 0.12s) cubic-bezier(0.2, 1.6, 0.4, 1) forwards; }
.ic.is-in .ic-packet { opacity: 0.95; }

@keyframes ic-draw { to { stroke-dashoffset: 0; } }
@keyframes ic-pop { from { opacity: 0; transform: scale(0); } to { opacity: 1; transform: scale(1); } }

.ic.has-active .ic-link:not(.is-active) { opacity: 0.35; }
.ic-link { transition: opacity 0.3s ease; }
.ic-link.is-active .ic-link__glow { opacity: 0.95; }
.ic-link.is-active .ic-link__line { stroke: #e8e8ff; stroke-width: 3.2; }

/* core */
.ic-core {
  position: absolute;
  z-index: 1;
  opacity: 0;
  transform: translateY(40px) scale(0.92);
  transition: opacity 1s 0.3s ease, transform 1.2s 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.ic.is-in .ic-core { opacity: 1; transform: none; }

.ic-core__svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.ic-core__svg * { transform-box: fill-box; transform-origin: center; }

.ic-aura { animation: ic-aura 4s ease-in-out infinite; }

@keyframes ic-aura {
  0%, 100% { opacity: 0.6; transform: scale(0.95); }
  50% { opacity: 1; transform: scale(1.05); }
}

.ic.has-active .ic-aura { animation-duration: 1.6s; }

.ic-ring { fill: none; }
.ic-ring--outer { stroke: rgba(171, 170, 255, 0.35); stroke-width: 1.4; }
.ic-ring--main { stroke: #b6b4ff; stroke-width: 3; fill: rgba(135, 92, 233, 0.18); }
.ic-ring-core { animation: ic-beam 2.8s ease-in-out infinite; }

.ic-ring--pulse {
  stroke: rgba(196, 196, 255, 0.7);
  stroke-width: 1.6;
  animation: ic-ripple 3.2s ease-out infinite;
}

@keyframes ic-ripple {
  0% { transform: scale(0.6); opacity: 0.9; }
  100% { transform: scale(1.3); opacity: 0; }
}

@keyframes ic-beam {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; }
}

.ic-hexes { animation: ic-float 5s ease-in-out infinite; }

@keyframes ic-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.ic-hex-layer {
  fill: rgba(46, 48, 95, 0.9);
  stroke: rgba(214, 214, 255, 0.6);
  stroke-width: 2;
  stroke-linejoin: round;
}

.ic-hex-beam { animation: ic-beam 2.8s ease-in-out infinite; mix-blend-mode: screen; }

.ic-hex {
  stroke: #dbdbff;
  stroke-width: 2.6;
  stroke-linejoin: round;
}

.ic-hex-inner {
  stroke: rgba(212, 212, 255, 0.55);
  stroke-width: 1.4;
  stroke-linejoin: round;
}

.ic-hex-scan { animation: ic-scan 4.2s cubic-bezier(0.45, 0, 0.55, 1) infinite; }

@keyframes ic-scan {
  0% { transform: translateY(0); opacity: 0; }
  15% { opacity: 1; }
  85% { opacity: 0.8; }
  100% { transform: translateY(400px); opacity: 0; }
}

.ic-hex-run {
  fill: none;
  stroke: #fff;
  stroke-width: 3;
  stroke-linejoin: round;
  stroke-linecap: round;
  stroke-dasharray: 0.1 0.9;
  animation: ic-run-hex 3.6s linear infinite;
  filter: drop-shadow(0 0 6px #fff);
}

@keyframes ic-run-hex {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
}

.ic-core__label {
  position: absolute;
  left: 0;
  right: 0;
  top: 16%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--u) * 14);
  font-family: 'Manrope', 'Inter', sans-serif;
  font-size: max(13px, calc(var(--u) * 31));
  font-weight: 700;
  line-height: 1.15;
  text-align: center;
  text-shadow: 0 0 18px rgba(171, 170, 255, 0.8);
  animation: ic-float 5s ease-in-out infinite;
  pointer-events: none;
}

.ic-core__icon {
  width: calc(var(--u) * 84);
  height: calc(var(--u) * 84);
  min-width: 32px;
  min-height: 32px;
  color: #dcdcff;
  fill: rgba(161, 160, 255, 0.35);
  filter: drop-shadow(0 0 12px rgba(171, 170, 255, 0.9));
}

/* nodes */
.ic-node {
  position: absolute;
  z-index: 2;
  outline: none;
  opacity: 0;
  transition: opacity 0.8s ease, translate 0.9s cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: calc(0.6s + var(--i) * 0.12s);
}

.ic-node--in { translate: -60px 0; }
.ic-node--out { translate: 60px 0; }
.ic.is-in .ic-node { opacity: 1; translate: 0 0; }

.ic.is-in .ic-node { animation: ic-node-float 6s calc(var(--i) * -1.4s) ease-in-out infinite; }

@keyframes ic-node-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

.ic-node__inner {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  gap: calc(var(--u) * 24);
  padding: 0 calc(var(--u) * 30) 0 calc(var(--u) * 38);
  border: 1.5px solid rgba(188, 189, 255, 0.55);
  border-radius: calc(var(--u) * 26);
  background: linear-gradient(180deg, #292d58, #2e305f);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    inset 0 0 calc(var(--u) * 24) rgba(135, 92, 233, 0.18),
    0 0 calc(var(--u) * 26) rgba(135, 92, 233, 0.35);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: transform 0.4s cubic-bezier(0.2, 1, 0.3, 1), box-shadow 0.4s ease, border-color 0.4s ease;
}

.ic-node--l1 .ic-node__inner { transform: perspective(900px) rotateY(8deg) rotateZ(0.8deg); }
.ic-node--l2 .ic-node__inner { transform: perspective(900px) rotateY(8deg) rotateZ(-0.6deg); }
.ic-node--r1 .ic-node__inner { transform: perspective(900px) rotateY(-8deg) rotateZ(-0.6deg); }
.ic-node--r2 .ic-node__inner { transform: perspective(900px) rotateY(-8deg) rotateZ(0.5deg); }

.ic-node.is-active .ic-node__inner,
.ic-node:hover .ic-node__inner {
  transform: perspective(900px) translateY(-4px) scale(1.04);
  border-color: rgba(228, 228, 255, 0.95);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    inset 0 0 calc(var(--u) * 30) rgba(171, 170, 255, 0.3),
    0 0 calc(var(--u) * 44) rgba(135, 92, 233, 0.75);
}

.ic-node:focus-visible .ic-node__inner { outline: 2px solid rgba(214, 214, 255, 0.8); outline-offset: 3px; }

.ic-node__icon {
  flex: none;
  width: calc(var(--u) * 50);
  height: calc(var(--u) * 50);
  color: rgba(214, 214, 255, 0.8);
  fill: rgba(132, 130, 255, 0.28);
  filter: drop-shadow(0 0 8px rgba(135, 92, 233, 0.6));
}

.ic-node__label {
  font-size: calc(var(--u) * 22);
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  color: #fff;
}

/* ---------------- Small screens ---------------- */
@container ic (max-width: 760px) {
  .ic-head { padding: 56px 20px 0; }
  .ic-kicker { font-size: 11px; gap: 10px; }
  .ic-title { margin-top: 14px; font-size: clamp(26px, 7vw, 40px); }
  .ic-title__line { display: inline; }
  .ic-title__line + .ic-title__line::before { content: ' '; }
  .ic-sub { margin-top: 14px; font-size: 15px; }

  .ic-visual {
    aspect-ratio: auto;
    margin-top: 12px;
    padding: 0 16px 48px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .ic-links { display: none; }

  .ic-core {
    position: relative;
    grid-column: 1 / -1;
    left: auto !important;
    top: auto !important;
    width: min(100%, 420px) !important;
    height: auto !important;
    aspect-ratio: 596 / 440;
    margin: 0 auto;
  }

  .ic-core__label { font-size: clamp(14px, 4.4vw, 22px); gap: 8px; }
  .ic-core__icon { width: 40px; height: 40px; }

  .ic-node {
    position: relative;
    left: auto !important;
    top: auto !important;
    width: auto !important;
    height: 72px !important;
  }

  .ic-node__inner {
    gap: 10px;
    padding: 0 12px;
    border-radius: 16px;
    transform: none !important;
  }

  .ic-node__icon { width: 28px; height: 28px; }
  .ic-node__label { font-size: 14px; }
}

@media (prefers-reduced-motion: reduce) {
  .ic-packet, .ic-comet, .ic-hex-scan, .ic-ring--pulse { display: none; }
}
`;

if (typeof document !== 'undefined' && !document.getElementById('style-IntelligenceEngine')) {
  const tag = document.createElement('style');
  tag.id = 'style-IntelligenceEngine';
  tag.textContent = INTELLIGENCE_ENGINE_CSS;
  document.head.appendChild(tag);
}
