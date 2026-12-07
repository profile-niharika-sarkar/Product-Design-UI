import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BedDouble, Database, History, Layers, Search, ShieldCheck, SlidersHorizontal, Zap } from 'lucide-react';

type Filter = 'all' | 'mapping' | 'apis' | 'sync' | 'content';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All Capabilities' },
  { id: 'mapping', label: 'Mapping' },
  { id: 'apis', label: 'APIs' },
  { id: 'sync', label: 'Synchronization' },
  { id: 'content', label: 'Content Management' },
];

const CAPABILITIES: { name: string[]; desc: string; Icon: React.FC<any>; tags: Filter[] }[] = [
  { name: ['Extranet Mapping'], desc: 'Connect accommodation content via supplier extranets.', Icon: Database, tags: ['mapping', 'content'] },
  { name: ['Brand Mapping'], desc: 'Organize properties in relation to their hotel brands.', Icon: Layers, tags: ['mapping', 'content'] },
  { name: ['Sync History'], desc: 'Review synchronization activity for accommodation.', Icon: History, tags: ['sync'] },
  { name: ['Mapping API'], desc: 'Integrate mapping data into travel technology workflows.', Icon: Zap, tags: ['apis', 'mapping'] },
  { name: ['Find Match API'], desc: 'Find a mapped property using incoming details.', Icon: Search, tags: ['apis'] },
  { name: ['Preferred Supplier', 'Room Content'], desc: 'Work with preferred supplier room content.', Icon: BedDouble, tags: ['content'] },
  { name: ['On-the-Fly Mapping'], desc: 'Request a mapping as part of an on-demand workflow.', Icon: SlidersHorizontal, tags: ['mapping', 'apis'] },
  { name: ['Reconfirmation Automation', 'through Zeal Connect'], desc: 'Connect to post-booking reconfirmation workflows.', Icon: ShieldCheck, tags: ['sync'] },
];

interface PlatformCapabilitiesProps {
  onOpenDemo: () => void;
}

export const PlatformCapabilities: React.FC<PlatformCapabilitiesProps> = ({ onOpenDemo }) => {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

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

  const onCardMove = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--sx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--sy', `${e.clientY - r.top}px`);
  };

  return (
    <section ref={ref} className={`pc${inView ? ' is-in' : ''}`} aria-labelledby="pc-heading">
      <svg className="pc-arcs" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="pc-arc" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#875ce9" stopOpacity="0" />
            <stop offset="0.55" stopColor="#a7a5ff" stopOpacity="1" />
            <stop offset="1" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0.1" />
          </linearGradient>
          <filter id="pc-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <path d="M -20 250 Q 110 60 330 -20" stroke="url(#pc-arc)" strokeWidth="12" filter="url(#pc-soft)" className="pc-arc-glow" />
        <path d="M -20 250 Q 110 60 330 -20" stroke="url(#pc-arc)" strokeWidth="2.5" />
        <path d="M -20 250 Q 110 60 330 -20" className="pc-comet" pathLength={1} />
        <path d="M 1360 960 Q 1560 880 1690 780" stroke="url(#pc-arc)" strokeWidth="12" filter="url(#pc-soft)" className="pc-arc-glow" />
        <path d="M 1360 960 Q 1560 880 1690 780" stroke="url(#pc-arc)" strokeWidth="2.5" />
        <path d="M 1360 960 Q 1560 880 1690 780" className="pc-comet pc-comet--b" pathLength={1} />
      </svg>

      <div className="pc-wrap">
        <header className="pc-head">
          <p className="pc-kicker pc-reveal" style={{ ['--d' as string]: '0s' }}>
            <span className="pc-kicker__line" />
            PLATFORM CAPABILITIES
            <span className="pc-kicker__line" />
          </p>
          <h2 id="pc-heading" className="pc-title pc-reveal" style={{ ['--d' as string]: '0.12s' }}>
            Powerful Mapping. Seamless <span className="pc-accent">Integration.</span>
          </h2>
          <p className="pc-sub pc-reveal" style={{ ['--d' as string]: '0.24s' }}>
            A complete suite to connect, map, and manage accommodation content at scale.
          </p>
          <div className="pc-filters pc-reveal" role="group" aria-label="Filter capabilities" style={{ ['--d' as string]: '0.36s' }}>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                className={`pc-filter${filter === f.id ? ' is-active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </header>

        <div className="pc-body">
          {/* floating VT layer stack */}
          <div className="pc-stack" aria-hidden="true">
            <div className="pc-stack__scene">
              <span className="pc-slab pc-slab--3" />
              <span className="pc-slab pc-slab--2" />
              <span className="pc-slab pc-slab--1">
                <span className="pc-slab__text">VT</span>
                <span className="pc-slab__shine" />
              </span>
            </div>
            <span className="pc-stack__floor" />
          </div>

          <ul className="pc-grid">
            {CAPABILITIES.map(({ name, desc, Icon, tags }, i) => {
              const match = filter === 'all' || tags.includes(filter);
              return (
                <li
                  key={name.join(' ')}
                  className={`pc-card${match ? '' : ' is-dim'}`}
                  style={{ ['--i' as string]: i }}
                  onPointerMove={onCardMove}
                  aria-hidden={!match}
                >
                  <span className="pc-card__spot" aria-hidden="true" />
                  <Icon className="pc-card__icon" strokeWidth={1.6} aria-hidden="true" />
                  <h3 className="pc-card__title">
                    {name.map((n, k) => (
                      <React.Fragment key={k}>
                        {k > 0 && <br />}
                        {n}
                      </React.Fragment>
                    ))}
                  </h3>
                  <p className="pc-card__desc">{desc}</p>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="pc-cta-row pc-reveal" style={{ ['--d' as string]: '0.6s' }}>
          <button type="button" className="pc-cta" onClick={onOpenDemo}>
            Discuss your requirements
            <ArrowRight className="pc-cta__arrow" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Component styles (merged from PlatformCapabilities.css)                           */
/* ------------------------------------------------------------------ */
const PLATFORM_CAPABILITIES_CSS = `
/* =====================================================================
   Scene 06 — Platform Capabilities
   --u = one design pixel (design is 1672 wide).
   ===================================================================== */

.pc {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(ellipse 30% 40% at 12% 62%, rgba(99, 102, 241, 0.28), transparent 70%),
    radial-gradient(ellipse 35% 40% at 0% 10%, rgba(99, 102, 241, 0.25), transparent 70%),
    radial-gradient(ellipse 35% 40% at 100% 95%, rgba(99, 102, 241, 0.25), transparent 70%),
    #040515;
  font-family: 'Inter', system-ui, sans-serif;
  color: #fff;
}

.pc-wrap {
  --u: calc(100cqw / 1672);
  position: relative;
  z-index: 1;
  max-width: var(--page-max, 1280px);
  margin: 0 auto;
  container-type: inline-size;
  container-name: pc;
  padding-bottom: calc(min(100vw, 1280px) / 1672 * 66);
}

/* arcs */
.pc-arcs {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

.pc-arcs path { fill: none; stroke-linecap: round; }
.pc-arc-glow { animation: pc-breathe 5s ease-in-out infinite; }

@keyframes pc-breathe {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.95; }
}

.pc-comet {
  stroke: #fff;
  stroke-width: 3.5;
  stroke-dasharray: 0.12 0.88;
  animation: pc-run 4.6s linear infinite;
}

.pc-comet--b { animation-delay: -2.3s; animation-duration: 5.4s; }

@keyframes pc-run {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: -0.12; }
}

/* ---------------- Heading ---------------- */
.pc-head {
  padding: calc(var(--u) * 58) 16px 0;
  text-align: center;
}

.pc-reveal {
  opacity: 0;
  transform: translateY(24px);
  filter: blur(6px);
  transition: opacity 0.9s var(--d) ease, transform 0.9s var(--d) cubic-bezier(0.16, 1, 0.3, 1), filter 0.9s var(--d) ease;
}

.pc.is-in .pc-reveal { opacity: 1; transform: none; filter: none; }

.pc-kicker {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--u) * 14);
  margin: 0;
  font-size: max(11px, calc(var(--u) * 21));
  font-weight: 600;
  letter-spacing: 0.01em;
  color: rgba(214, 214, 255, 0.8);
}

.pc-kicker__dot { margin: 0 calc(var(--u) * 4); }

.pc-kicker__line {
  width: max(24px, calc(var(--u) * 47));
  height: 2px;
  margin: 0 calc(var(--u) * 12);
  border-radius: 2px;
  background: #8082ff;
}

.pc-title {
  margin: calc(var(--u) * 14) 0 0;
  font-family: 'Manrope', 'Inter', system-ui, sans-serif;
  font-size: max(26px, calc(var(--u) * 53));
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.015em;
}

.pc-accent {
  background: linear-gradient(90deg, rgba(214, 214, 255, 0.8), #8d8ff8, rgba(214, 214, 255, 0.8));
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: pc-shimmer 6s ease-in-out infinite alternate;
}

@keyframes pc-shimmer {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}

.pc-sub {
  margin: calc(var(--u) * 14) 0 0;
  font-size: max(14px, calc(var(--u) * 22));
  color: #cfd0e6;
}

.pc-filters {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: max(8px, calc(var(--u) * 23));
  margin-top: calc(var(--u) * 38);
}

.pc-filter {
  height: max(36px, calc(var(--u) * 44));
  padding: 0 max(14px, calc(var(--u) * 24));
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 999px;
  background: rgba(10, 12, 36, 0.4);
  font-size: max(13px, calc(var(--u) * 17));
  font-weight: 500;
  color: #fff;
  cursor: pointer;
  transition: background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease;
}

.pc-filter:hover { border-color: rgba(214, 214, 255, 0.72); transform: translateY(-1px); }

.pc-filter.is-active {
  border-color: rgba(200, 201, 255, 0.6);
  background: #6366F1;
  box-shadow: 0 0 calc(var(--u) * 24) rgba(135, 92, 233, 0.6);
}

/* ---------------- Body ---------------- */
.pc-body {
  display: grid;
  grid-template-columns: calc(var(--u) * 440) 1fr;
  align-items: center;
  margin-top: calc(var(--u) * 44);
  padding-right: calc(var(--u) * 57);
}

/* VT stack */
.pc-stack {
  position: relative;
  align-self: stretch;
  opacity: 0;
  transform: translateX(-40px);
  transition: opacity 1s 0.3s ease, transform 1.2s 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.pc.is-in .pc-stack { opacity: 1; transform: none; }

.pc-stack__scene {
  position: absolute;
  left: calc(var(--u) * 230);
  top: calc(var(--u) * 140);
  width: 0;
  height: 0;
}

.pc-slab {
  position: absolute;
  left: calc(var(--u) * -125);
  top: calc(var(--u) * -125);
  width: calc(var(--u) * 250);
  height: calc(var(--u) * 250);
  border-radius: calc(var(--u) * 42);
  transform: rotateX(56deg) rotateZ(-38deg);
  translate: 0 var(--off);
  animation: pc-slab-float 5s ease-in-out infinite;
}

@keyframes pc-slab-float {
  0%, 100% { translate: 0 var(--off); }
  50% { translate: 0 calc(var(--off) - var(--lift)); }
}

.pc-slab--3 {
  --off: calc(var(--u) * 150);
  --lift: calc(var(--u) * 6);
  border: 2px solid rgba(214, 214, 255, 0.4);
  background: rgba(46, 48, 95, 0.75);
  box-shadow: 0 0 40px rgba(135, 92, 233, 0.5), inset 0 0 30px rgba(171, 170, 255, 0.25);
  animation-delay: -1.2s;
}

.pc-slab--2 {
  --off: calc(var(--u) * 82);
  --lift: calc(var(--u) * 12);
  border: 2px solid rgba(214, 214, 255, 0.48);
  background: rgba(46, 48, 95, 0.8);
  box-shadow: 0 0 34px rgba(135, 92, 233, 0.45), inset 0 0 30px rgba(171, 170, 255, 0.25);
  animation-delay: -0.6s;
}

.pc-slab--1 {
  --off: 0px;
  --lift: calc(var(--u) * 20);
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 2px solid rgba(214, 214, 255, 0.72);
  background:
    radial-gradient(ellipse 70% 70% at 30% 25%, rgba(214, 214, 255, 0.176), transparent 60%),
    linear-gradient(135deg, #343970, #2e305f 70%);
  box-shadow:
    0 calc(var(--u) * 8) 0 rgba(52, 57, 112, 0.95),
    0 calc(var(--u) * 14) 0 rgba(46, 48, 95, 0.9),
    0 0 60px rgba(135, 92, 233, 0.7),
    inset 0 0 26px rgba(255, 255, 255, 0.35);
}

.pc-slab__text {
  font-family: 'Manrope', 'Inter', sans-serif;
  font-size: calc(var(--u) * 92);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: #fff;
  text-shadow: 0 calc(var(--u) * 4) 0 rgba(80, 81, 230, 0.8), 0 0 18px rgba(255, 255, 255, 0.6);
  transform: scaleX(1.08);
}

.pc-slab__shine {
  position: absolute;
  inset: -40%;
  background: linear-gradient(110deg, transparent 40%, rgba(255, 255, 255, 0.55) 50%, transparent 60%);
  animation: pc-shine 4.5s ease-in-out infinite;
}

@keyframes pc-shine {
  0% { transform: translateX(-60%); }
  50%, 100% { transform: translateX(60%); }
}

.pc-stack__floor {
  position: absolute;
  left: calc(var(--u) * 40);
  top: calc(var(--u) * 370);
  width: calc(var(--u) * 340);
  height: calc(var(--u) * 26);
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(202, 200, 255, 0.9), rgba(135, 92, 233, 0.45) 40%, transparent 70%);
  filter: blur(4px);
  animation: pc-floor 5s ease-in-out infinite;
}

@keyframes pc-floor {
  0%, 100% { opacity: 0.6; transform: scaleX(0.9); }
  50% { opacity: 1; transform: scaleX(1.05); }
}

/* grid */
.pc-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: calc(var(--u) * 22) calc(var(--u) * 18);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pc-card {
  position: relative;
  min-height: calc(var(--u) * 200);
  padding: calc(var(--u) * 26) calc(var(--u) * 20) calc(var(--u) * 28) calc(var(--u) * 30);
  overflow: hidden;
  border: 1px solid #2D313E;
  border-radius: calc(var(--u) * 16);
  background: linear-gradient(170deg, rgba(46, 48, 95, 0.78), rgba(46, 48, 95, 0.5));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 18px 40px rgba(2, 3, 14, 0.35);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  opacity: 0;
  transform: translateY(40px);
  transition:
    opacity 0.45s ease,
    transform 0.45s cubic-bezier(0.2, 1, 0.3, 1),
    border-color 0.35s ease,
    box-shadow 0.35s ease,
    filter 0.45s ease;
}

.pc.is-in .pc-card {
  opacity: 1;
  transform: none;
  animation: pc-card-in 0.9s calc(0.45s + var(--i) * 0.08s) cubic-bezier(0.16, 1, 0.3, 1) backwards;
}

@keyframes pc-card-in {
  from { opacity: 0; transform: translateY(40px); }
}

.pc.is-in .pc-card:hover {
  transform: translateY(-6px);
  border-color: rgba(169, 165, 255, 0.85);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 0 calc(var(--u) * 36) rgba(135, 92, 233, 0.5), 0 24px 50px rgba(2, 3, 14, 0.45);
}

.pc.is-in .pc-card.is-dim {
  opacity: 0.25;
  transform: scale(0.96);
  filter: saturate(0.3);
  pointer-events: none;
}

.pc-card__spot {
  position: absolute;
  inset: 0;
  background: radial-gradient(220px circle at var(--sx, 50%) var(--sy, 0%), rgba(173, 170, 255, 0.18), transparent 60%);
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.pc-card:hover .pc-card__spot { opacity: 1; }

.pc-card__icon {
  position: relative;
  width: max(26px, calc(var(--u) * 42));
  height: max(26px, calc(var(--u) * 42));
  color: rgba(214, 214, 255, 0.8);
  filter: drop-shadow(0 0 8px rgba(135, 92, 233, 0.45));
  transition: transform 0.45s cubic-bezier(0.2, 1.4, 0.4, 1), color 0.3s ease;
}

.pc-card:hover .pc-card__icon { transform: translateY(-3px) scale(1.12); color: #cac8ff; }

.pc-card__title {
  position: relative;
  margin: calc(var(--u) * 22) 0 0;
  font-family: 'Manrope', 'Inter', sans-serif;
  font-size: max(15px, calc(var(--u) * 20.5));
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.pc-card:nth-child(8) .pc-card__title { font-size: max(14px, calc(var(--u) * 19)); letter-spacing: -0.02em; }

.pc-card__desc {
  position: relative;
  margin: calc(var(--u) * 12) 0 0;
  font-size: max(13px, calc(var(--u) * 17.5));
  line-height: 1.4;
  color: #c9cae2;
}

/* CTA */
.pc-cta-row {
  display: flex;
  justify-content: center;
  margin-top: calc(var(--u) * 62);
}

.pc-cta {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--u) * 14);
  min-width: calc(var(--u) * 353);
  height: max(48px, calc(var(--u) * 56));
  padding: 0 max(24px, calc(var(--u) * 34));
  overflow: hidden;
  border: 1px solid rgba(200, 201, 255, 0.55);
  border-radius: 999px;
  background: #6366F1;
  font-family: 'Manrope', 'Inter', sans-serif;
  font-size: max(15px, calc(var(--u) * 20.5));
  font-weight: 700;
  color: #fff;
  cursor: pointer;
  animation: pc-pulse 3s ease-in-out infinite;
  transition: transform 0.3s cubic-bezier(0.2, 1, 0.3, 1);
}

.pc-cta::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 30%, rgba(255, 255, 255, 0.4) 50%, transparent 70%);
  transform: translateX(-120%);
  animation: pc-btn-shine 4.5s 1.5s ease-in-out infinite;
}

@keyframes pc-btn-shine {
  0% { transform: translateX(-120%); }
  35%, 100% { transform: translateX(120%); }
}

@keyframes pc-pulse {
  0%, 100% { box-shadow: 0 0 calc(var(--u) * 22) rgba(135, 92, 233, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.3); }
  50% { box-shadow: 0 0 calc(var(--u) * 40) rgba(135, 92, 233, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.3); }
}

.pc-cta:hover { transform: translateY(-2px); }

.pc-cta__arrow {
  width: max(16px, calc(var(--u) * 20));
  height: max(16px, calc(var(--u) * 20));
  transition: transform 0.3s ease;
}

.pc-cta:hover .pc-cta__arrow { transform: translateX(4px); }

/* ---------------- Responsive ---------------- */
@container pc (max-width: 1150px) {
  .pc-body { grid-template-columns: 1fr; padding: 0 16px; }
  .pc-stack { display: none; }
  .pc-card { min-height: 0; padding: 20px 18px 22px; border-radius: 14px; }
  .pc-card__title { margin-top: 14px; }
  .pc-card__desc { margin-top: 8px; }
  .pc-grid { gap: 14px; }
}

@container pc (max-width: 760px) {
  .pc-head { padding-top: 56px; }
  .pc-kicker { font-size: 11px; gap: 6px; }
  .pc-kicker__line { margin: 0 4px; }
  .pc-title { margin-top: 14px; font-size: clamp(26px, 7.4vw, 40px); }
  .pc-sub { font-size: 15px; }
  .pc-filters { margin-top: 22px; }
  .pc-body { margin-top: 24px; }
  .pc-grid { grid-template-columns: repeat(2, 1fr); }
  .pc-cta-row { margin-top: 32px; padding-bottom: 40px; }
}

@container pc (max-width: 480px) {
  .pc-grid { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .pc-comet { display: none; }
}
`;

if (typeof document !== 'undefined' && !document.getElementById('style-PlatformCapabilities')) {
  const tag = document.createElement('style');
  tag.id = 'style-PlatformCapabilities';
  tag.textContent = PLATFORM_CAPABILITIES_CSS;
  document.head.appendChild(tag);
}
