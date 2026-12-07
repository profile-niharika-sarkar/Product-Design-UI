import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Building2, Cpu, Layers, Plane } from 'lucide-react';
import { NavRoute } from '../types';

/* X-shaped network glyph used in the design for aggregators */
const NetworkX: React.FC<React.SVGProps<SVGSVGElement> & { strokeWidth?: number }> = ({ strokeWidth = 1.7, ...props }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" {...props}>
    <path d="M6.3 6.3l3.6 3.6M17.7 6.3l-3.6 3.6M6.3 17.7l3.6-3.6M17.7 17.7l-3.6-3.6" />
    <circle cx="12" cy="12" r="2.6" />
    <circle cx="4.6" cy="4.6" r="2.4" />
    <circle cx="19.4" cy="4.6" r="2.4" />
    <circle cx="4.6" cy="19.4" r="2.4" />
    <circle cx="19.4" cy="19.4" r="2.4" />
  </svg>
);

const SOLUTIONS: { title: string[]; desc: string; Icon: React.FC<any>; route: NavRoute }[] = [
  { title: ['OTAs'], desc: 'Connect accommodation records from multiple sources.', Icon: Plane, route: 'solution-otas' },
  { title: ['Bedbanks'], desc: 'Structure and map content for your distribution workflow.', Icon: Layers, route: 'solution-bedbanks' },
  { title: ['Hotel', 'Wholesalers'], desc: 'Work with connected hotel and room information across suppliers.', Icon: Building2, route: 'solution-wholesalers' },
  { title: ['Travel', 'Aggregators'], desc: 'Bring accommodation content together for search and comparison.', Icon: NetworkX, route: 'solution-aggregators' },
  { title: ['Travel', 'Technology Providers'], desc: 'Integrate accommodation mapping into travel platforms and workflows.', Icon: Cpu, route: 'solution-tech' },
];

interface EcosystemSolutionsProps {
  onNavigate?: (route: NavRoute) => void;
}

export const EcosystemSolutions: React.FC<EcosystemSolutionsProps> = ({ onNavigate }) => {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [active, setActive] = useState(2);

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
    <section ref={ref} className={`es${inView ? ' is-in' : ''}`} aria-labelledby="es-heading">
      <svg className="es-arcs" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="es-arc" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#875ce9" stopOpacity="0" />
            <stop offset="0.55" stopColor="#a7a5ff" stopOpacity="1" />
            <stop offset="1" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0.1" />
          </linearGradient>
          <filter id="es-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <path d="M -20 210 Q 80 50 260 -20" stroke="url(#es-arc)" strokeWidth="12" filter="url(#es-soft)" className="es-arc-glow" />
        <path d="M -20 210 Q 80 50 260 -20" stroke="url(#es-arc)" strokeWidth="2.5" />
        <path d="M -20 210 Q 80 50 260 -20" className="es-comet" pathLength={1} />
        <path d="M 1380 960 Q 1560 880 1690 790" stroke="url(#es-arc)" strokeWidth="12" filter="url(#es-soft)" className="es-arc-glow" />
        <path d="M 1380 960 Q 1560 880 1690 790" stroke="url(#es-arc)" strokeWidth="2.5" />
        <path d="M 1380 960 Q 1560 880 1690 790" className="es-comet es-comet--b" pathLength={1} />
      </svg>

      <div className="es-wrap">
        <header className="es-head">
          <p className="es-kicker es-reveal" style={{ ['--d' as string]: '0s' }}>
            <span className="es-kicker__line" />
            SOLUTIONS
            <span className="es-kicker__line" />
          </p>
          <h2 id="es-heading" className="es-title es-reveal" style={{ ['--d' as string]: '0.12s' }}>
            Built for the Travel
            <br />
            Distribution <span className="es-accent">Ecosystem.</span>
          </h2>
          <p className="es-sub es-reveal" style={{ ['--d' as string]: '0.24s' }}>
            Accommodation content intelligence for the businesses that connect travel supply and distribution.
          </p>
        </header>

        <ul className="es-grid">
          {SOLUTIONS.map(({ title, desc, Icon, route }, i) => (
            <li
              key={route}
              className={`es-card${active === i ? ' is-active' : ''}`}
              style={{ ['--i' as string]: i }}
              onPointerEnter={() => setActive(i)}
              onPointerMove={onCardMove}
              onFocus={() => setActive(i)}
            >
              <span className="es-card__spot" aria-hidden="true" />
              <span className="es-card__icon">
                <Icon strokeWidth={1.7} aria-hidden="true" />
              </span>
              <h3 className="es-card__title">
                {title.map((t, k) => (
                  <React.Fragment key={k}>
                    {k > 0 && <br />}
                    {t}
                  </React.Fragment>
                ))}
              </h3>
              <p className="es-card__desc">{desc}</p>
              <button
                type="button"
                className="es-card__go"
                aria-label={`Explore solutions for ${title.join(' ')}`}
                onClick={() => onNavigate?.(route)}
              >
                <ArrowRight aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Component styles (merged from EcosystemSolutions.css)                           */
/* ------------------------------------------------------------------ */
const ECOSYSTEM_SOLUTIONS_CSS = `
/* =====================================================================
   Solutions — Built for the Travel Distribution Ecosystem
   --u = one design pixel (design is 1672 wide).
   ===================================================================== */

.es {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(ellipse 40% 35% at 50% 45%, rgba(99, 102, 241, 0.16), transparent 70%),
    radial-gradient(ellipse 35% 40% at 0% 15%, rgba(99, 102, 241, 0.25), transparent 70%),
    radial-gradient(ellipse 35% 40% at 100% 95%, rgba(99, 102, 241, 0.25), transparent 70%),
    #040515;
  font-family: 'Inter', system-ui, sans-serif;
  color: #fff;
}

.es-wrap {
  --u: calc(100cqw / 1672);
  position: relative;
  z-index: 1;
  max-width: var(--page-max, 1280px);
  margin: 0 auto;
  container-type: inline-size;
  container-name: es;
  padding-bottom: calc(min(100vw, 1280px) / 1672 * 150);
}

/* corner arcs */
.es-arcs {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

.es-arcs path { fill: none; stroke-linecap: round; }
.es-arc-glow { animation: es-breathe 5s ease-in-out infinite; }

@keyframes es-breathe {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.95; }
}

.es-comet {
  stroke: #fff;
  stroke-width: 3.5;
  stroke-dasharray: 0.12 0.88;
  animation: es-run 4.6s linear infinite;
}

.es-comet--b { animation-delay: -2.3s; animation-duration: 5.4s; }

@keyframes es-run {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: -0.12; }
}

/* ---------------- Heading ---------------- */
.es-head {
  padding-top: calc(var(--u) * 86);
  text-align: center;
}

.es-reveal {
  opacity: 0;
  transform: translateY(24px);
  filter: blur(6px);
  transition: opacity 0.9s var(--d) ease, transform 0.9s var(--d) cubic-bezier(0.16, 1, 0.3, 1), filter 0.9s var(--d) ease;
}

.es.is-in .es-reveal { opacity: 1; transform: none; filter: none; }

.es-kicker {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--u) * 20);
  margin: 0;
  font-size: max(11px, calc(var(--u) * 21));
  font-weight: 600;
  letter-spacing: 0.02em;
  color: rgba(214, 214, 255, 0.8);
}

.es-kicker__line {
  width: max(24px, calc(var(--u) * 60));
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, #8b8cff);
}

.es-kicker__line:last-child { background: linear-gradient(90deg, #8b8cff, transparent); }

.es-title {
  margin: calc(var(--u) * 30) 0 0;
  font-family: 'Manrope', 'Inter', system-ui, sans-serif;
  font-size: max(26px, calc(var(--u) * 63));
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.01em;
}

.es-accent {
  background: linear-gradient(90deg, rgba(214, 214, 255, 0.8), #8d8ff8, rgba(214, 214, 255, 0.8));
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: es-shimmer 6s ease-in-out infinite alternate;
}

@keyframes es-shimmer {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}

.es-sub {
  margin: calc(var(--u) * 30) auto 0;
  max-width: 62em;
  font-size: max(14px, calc(var(--u) * 22));
  line-height: 1.5;
  color: #cfd0e6;
}

/* ---------------- Cards ---------------- */
.es-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: calc(var(--u) * 18);
  margin: calc(var(--u) * 72) calc(var(--u) * 68) 0 calc(var(--u) * 82);
  padding: 0;
  list-style: none;
}

.es-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: calc(var(--u) * 384);
  padding: calc(var(--u) * 36) calc(var(--u) * 28) calc(var(--u) * 26) calc(var(--u) * 42);
  overflow: hidden;
  border: 1px solid #2D313E;
  border-radius: calc(var(--u) * 30);
  background: linear-gradient(170deg, rgba(46, 48, 95, 0.78), rgba(46, 48, 95, 0.5));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 20px 50px rgba(2, 3, 14, 0.4);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  opacity: 0;
  transform: translateY(50px);
  transition:
    opacity 0.8s calc(0.35s + var(--i) * 0.1s) ease,
    transform 0.5s cubic-bezier(0.2, 1, 0.3, 1),
    border-color 0.45s ease,
    box-shadow 0.45s ease,
    background 0.45s ease;
}

.es.is-in .es-card {
  opacity: 1;
  transform: none;
  animation: es-card-in 0.9s calc(0.35s + var(--i) * 0.1s) cubic-bezier(0.16, 1, 0.3, 1) backwards;
}

@keyframes es-card-in {
  from { transform: translateY(50px); }
  to { transform: none; }
}

/* active (hovered / default middle) card */
.es-card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background:
    radial-gradient(ellipse 90% 60% at 50% 0%, rgba(99, 102, 241, 0.4), transparent 70%),
    linear-gradient(180deg, #292d58, #2e305f);
  opacity: 0;
  transition: opacity 0.45s ease;
  pointer-events: none;
}

.es.is-in .es-card.is-active { transform: translateY(-6px); }

.es-card.is-active {
  border-color: rgba(166, 160, 255, 0.95);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 0 calc(var(--u) * 40) rgba(135, 92, 233, 0.6),
    0 24px 60px rgba(2, 3, 14, 0.5);
}

.es-card.is-active::before { opacity: 1; }

/* pointer spotlight */
.es-card__spot {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(240px circle at var(--sx, 50%) var(--sy, 0%), rgba(202, 200, 255, 0.16), transparent 60%);
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.es-card:hover .es-card__spot { opacity: 1; }

.es-card > *:not(.es-card__spot) { position: relative; }

.es-card__icon {
  display: grid;
  place-items: center;
  width: max(44px, calc(var(--u) * 82));
  height: max(44px, calc(var(--u) * 82));
  border-radius: calc(var(--u) * 18);
  background: #2e305f;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 0 0 1px rgba(214, 214, 255, 0.096);
  color: rgba(214, 214, 255, 0.8);
  transition: transform 0.45s cubic-bezier(0.2, 1.4, 0.4, 1), background 0.45s ease, color 0.45s ease;
}

.es-card__icon svg { width: 50%; height: 50%; }

.es-card.is-active .es-card__icon {
  transform: translateY(-3px) rotate(-6deg) scale(1.06);
  background: #292d58;
  color: rgba(214, 214, 255, 0.8);
}

.es-card__title {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 2.4em;
  margin: calc(var(--u) * 28) 0 0;
  font-family: 'Manrope', 'Inter', sans-serif;
  font-size: max(16px, calc(var(--u) * 25));
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.005em;
}

.es-card:nth-child(5) { padding-right: calc(var(--u) * 16); }
.es-card:nth-child(5) .es-card__title { font-size: max(15px, calc(var(--u) * 21.5)); letter-spacing: -0.02em; white-space: nowrap; }

.es-card__desc {
  margin: calc(var(--u) * 22) 0 calc(var(--u) * 24);
  font-size: max(13px, calc(var(--u) * 18));
  line-height: 1.52;
  color: #c9cae2;
}

.es-card__go {
  display: grid;
  place-items: center;
  width: max(40px, calc(var(--u) * 53));
  height: max(40px, calc(var(--u) * 53));
  margin-top: auto;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
  cursor: pointer;
  transition: background 0.35s ease, color 0.35s ease, transform 0.35s cubic-bezier(0.2, 1.4, 0.4, 1), box-shadow 0.35s ease;
}

.es-card__go svg { width: 44%; height: 44%; transition: transform 0.35s ease; }

.es-card.is-active .es-card__go {
  background: #8f8bff;
  color: #0f103a;
  box-shadow: 0 0 22px rgba(143, 139, 255, 0.7);
}

.es-card__go:hover { transform: scale(1.08); }
.es-card__go:hover svg { transform: translateX(3px); }

/* ---------------- Responsive ---------------- */
@container es (max-width: 1150px) {
  .es-grid { grid-template-columns: repeat(3, 1fr); gap: 14px; }
  .es-card { min-height: 300px; padding: 26px 22px 22px; border-radius: 22px; }
  .es-card__title { margin-top: 20px; }
  .es-card__desc { margin-top: 12px; margin-bottom: 18px; }
}

@container es (max-width: 760px) {
  .es-head { padding-top: 56px; }
  .es-kicker { font-size: 11px; gap: 10px; }
  .es-title { margin-top: 14px; font-size: clamp(26px, 7.4vw, 40px); }
  .es-sub { margin-top: 14px; font-size: 15px; }
  .es-grid { grid-template-columns: repeat(2, 1fr); margin-top: 32px; }
  .es-card { min-height: 0; }
  .es-card:last-child { grid-column: 1 / -1; }
}

@container es (max-width: 480px) {
  .es-grid { grid-template-columns: 1fr; }
}

@container es (max-width: 1150px) {
  .es-grid { margin-left: 16px; margin-right: 16px; }
}

@media (max-width: 760px) {
  .es-wrap { padding-bottom: 56px; }
}

@media (prefers-reduced-motion: reduce) {
  .es-comet { display: none; }
}
`;

if (typeof document !== 'undefined' && !document.getElementById('style-EcosystemSolutions')) {
  const tag = document.createElement('style');
  tag.id = 'style-EcosystemSolutions';
  tag.textContent = ECOSYSTEM_SOLUTIONS_CSS;
  document.head.appendChild(tag);
}
