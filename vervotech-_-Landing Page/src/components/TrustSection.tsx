import React, { useEffect, useRef, useState } from 'react';
import { Database, Network, ShieldCheck } from 'lucide-react';

const PRINCIPLES = [
  {
    title: 'Accommodation Focused',
    description: 'Hotel and room content are the focus of the mapping workflow.',
    Icon: Database,
  },
  {
    title: 'Built for Travel Businesses',
    description: 'Designed for travel distribution teams and technology providers.',
    Icon: Network,
  },
  {
    title: 'Your Supplier Relationships Matter',
    description: 'Connect accommodation content while keeping your business context in view.',
    Icon: ShieldCheck,
  },
];

export const TrustSection: React.FC = () => {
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
    <section ref={ref} className={`ts${inView ? ' is-in' : ''}`} aria-labelledby="trust-heading">
      {/* corner arcs + flowing waves */}
      <svg className="ts-bg" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ts-arc" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#6366F1" stopOpacity="0" />
            <stop offset="0.55" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="1" />
            <stop offset="1" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="ts-wave-a" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6366F1" stopOpacity="0.45" />
            <stop offset="1" stopColor="#2e305f" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ts-wave-b" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6366F1" stopOpacity="0.3" />
            <stop offset="1" stopColor="#040515" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ts-edge" x1="0" x2="1">
            <stop offset="0" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0" />
            <stop offset="0.3" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0.95" />
            <stop offset="0.7" stopColor="#8d8ff8" stopOpacity="0.7" />
            <stop offset="1" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0" />
          </linearGradient>
          <pattern id="ts-dots" width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill="rgba(214, 214, 255, 0.8)" />
          </pattern>
          <linearGradient id="ts-dot-fade" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.7" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.2" />
          </linearGradient>
          <mask id="ts-dot-mask">
            <rect x="0" y="0" width="1672" height="941" fill="url(#ts-dot-fade)" />
          </mask>
          <clipPath id="ts-ridge-clip">
            <path d="M 560 941 C 760 900 900 860 1080 820 C 1260 780 1420 770 1560 790 C 1620 798 1660 810 1700 820 L 1700 960 L 560 960 Z" />
          </clipPath>
          <filter id="ts-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>

        <path d="M -20 250 Q 130 60 360 -20" stroke="url(#ts-arc)" strokeWidth="12" fill="none" filter="url(#ts-soft)" className="ts-arc-glow" />
        <path d="M -20 250 Q 130 60 360 -20" stroke="url(#ts-arc)" strokeWidth="2.5" fill="none" />
        <path d="M -20 250 Q 130 60 360 -20" className="ts-comet" pathLength={1} />
        <path d="M 1480 830 Q 1600 790 1700 730" stroke="url(#ts-arc)" strokeWidth="12" fill="none" filter="url(#ts-soft)" className="ts-arc-glow" />
        <path d="M 1480 830 Q 1600 790 1700 730" stroke="url(#ts-arc)" strokeWidth="2.5" fill="none" />

        <g className="ts-wave ts-wave--back">
          <path d="M -40 820 C 120 770 240 755 330 762 C 470 772 600 830 760 880 C 860 910 940 930 1000 960 L -40 960 Z" fill="url(#ts-wave-a)" />
          <path d="M -40 820 C 120 770 240 755 330 762 C 470 772 600 830 760 880 C 860 910 940 930 1000 960" stroke="url(#ts-edge)" strokeWidth="2.5" fill="none" />
        </g>
        <g className="ts-wave ts-wave--front">
          <path d="M 560 941 C 760 900 900 860 1080 820 C 1260 780 1420 770 1560 790 C 1620 798 1660 810 1700 820 L 1700 960 L 560 960 Z" fill="url(#ts-wave-b)" />
          <g clipPath="url(#ts-ridge-clip)" mask="url(#ts-dot-mask)">
            <rect className="ts-dots" x="500" y="740" width="1260" height="240" fill="url(#ts-dots)" />
          </g>
          <path d="M 560 941 C 760 900 900 860 1080 820 C 1260 780 1420 770 1560 790 C 1620 798 1660 810 1700 820" stroke="url(#ts-edge)" strokeWidth="2" fill="none" opacity="0.8" />
        </g>
      </svg>

      <div className="ts-wrap">
        <header className="ts-head">
          <p className="ts-kicker ts-reveal" style={{ ['--d' as string]: '0s' }}>
            <span className="ts-kicker__line" />
            VERVOTECH
            <span className="ts-kicker__line" />
          </p>
          <h2 id="trust-heading" className="ts-title ts-reveal" style={{ ['--d' as string]: '0.12s' }}>
            Technology Built for
            <br />
            Travel <span className="ts-accent">Businesses.</span>
          </h2>
          <p className="ts-sub ts-reveal" style={{ ['--d' as string]: '0.24s' }}>
            A focused accommodation content platform for the needs of travel distribution.
          </p>
        </header>

        <ul className="ts-grid">
          {PRINCIPLES.map(({ title, description, Icon }, i) => (
            <li key={title} className="ts-item" style={{ ['--i' as string]: i }}>
              <span className="ts-icon">
                <Icon strokeWidth={1.7} aria-hidden="true" />
              </span>
              <h3 className="ts-item__title">{title}</h3>
              <p className="ts-item__desc">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Component styles (merged from TrustSection.css)                           */
/* ------------------------------------------------------------------ */
const TRUST_SECTION_CSS = `
/* =====================================================================
   Section 8 — Technology Built for Travel Businesses
   --u = one design pixel (design is 1672 wide, capped at --page-max).
   ===================================================================== */

.ts {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(ellipse 45% 40% at 50% 50%, rgba(99, 102, 241, 0.14), transparent 70%),
    radial-gradient(ellipse 35% 40% at 100% 20%, rgba(99, 102, 241, 0.16), transparent 70%),
    linear-gradient(180deg, #040515, #0b0d22 60%, #101331);
  font-family: 'Inter', system-ui, sans-serif;
  color: #fff;
}

.ts-wrap {
  --u: calc(100cqw / 1672);
  position: relative;
  z-index: 1;
  max-width: var(--page-max, 1280px);
  margin: 0 auto;
  container-type: inline-size;
  container-name: ts;
  padding-bottom: calc(min(100vw, 1280px) / 1672 * 210);
}

/* ---------------- Background ---------------- */
.ts-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

.ts-bg * { transform-box: fill-box; transform-origin: center; }

.ts-arc-glow { animation: ts-breathe 5s ease-in-out infinite; }

@keyframes ts-breathe {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.95; }
}

.ts-comet {
  fill: none;
  stroke: #fff;
  stroke-width: 3.5;
  stroke-linecap: round;
  stroke-dasharray: 0.12 0.88;
  animation: ts-run 4.8s linear infinite;
}

@keyframes ts-run {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: -0.12; }
}

.ts-wave--back { animation: ts-drift 14s ease-in-out infinite alternate; }
.ts-wave--front { animation: ts-drift 18s ease-in-out infinite alternate-reverse; }

@keyframes ts-drift {
  from { transform: translate(-24px, 4px); }
  to { transform: translate(24px, -6px); }
}

.ts-dots { animation: ts-dots 9s linear infinite; opacity: 0.85; }

@keyframes ts-dots {
  from { transform: translateX(0); }
  to { transform: translateX(-90px); }
}

/* ---------------- Heading ---------------- */
.ts-head {
  padding: calc(var(--u) * 96) 16px 0;
  text-align: center;
}

.ts-reveal {
  opacity: 0;
  transform: translateY(24px);
  filter: blur(6px);
  transition: opacity 0.9s var(--d) ease, transform 0.9s var(--d) cubic-bezier(0.16, 1, 0.3, 1), filter 0.9s var(--d) ease;
}

.ts.is-in .ts-reveal { opacity: 1; transform: none; filter: none; }

.ts-kicker {
  display: inline-flex;
  align-items: center;
  gap: calc(var(--u) * 26);
  margin: 0;
  font-size: max(12px, calc(var(--u) * 19));
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #F3F4FF;
}

.ts-kicker__line {
  width: max(24px, calc(var(--u) * 56));
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, rgba(214, 214, 255, 0.8));
}

.ts-kicker__line:last-child { background: linear-gradient(90deg, rgba(214, 214, 255, 0.8), transparent); }

.ts-title {
  margin: calc(var(--u) * 28) 0 0;
  font-family: 'Manrope', 'Inter', system-ui, sans-serif;
  font-size: max(26px, calc(var(--u) * 66));
  font-weight: 800;
  line-height: 1.04;
  letter-spacing: -0.02em;
}

.ts-accent {
  background: linear-gradient(90deg, rgba(214, 214, 255, 0.8), #8d8ff8, rgba(214, 214, 255, 0.8));
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ts-shimmer 6s ease-in-out infinite alternate;
}

@keyframes ts-shimmer {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}

.ts-sub {
  margin: calc(var(--u) * 26) 0 0;
  font-size: max(15px, calc(var(--u) * 23));
  line-height: 1.5;
  color: #DEDFF2;
}

/* ---------------- Principles ---------------- */
.ts-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: calc(var(--u) * 88) calc(var(--u) * 75) 0;
  padding: 0;
  list-style: none;
}

.ts-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 calc(var(--u) * 30);
  text-align: center;
  opacity: 0;
  transform: translateY(36px);
  transition: opacity 0.9s calc(0.4s + var(--i) * 0.15s) ease, transform 0.9s calc(0.4s + var(--i) * 0.15s) cubic-bezier(0.16, 1, 0.3, 1);
}

.ts.is-in .ts-item { opacity: 1; transform: none; }

/* vertical dividers */
.ts-item + .ts-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: calc(var(--u) * 32);
  height: calc(var(--u) * 205);
  width: 1px;
  background: linear-gradient(180deg, transparent, rgba(214, 214, 255, 0.36), transparent);
  transform: scaleY(0);
  transition: transform 1.2s calc(0.9s + var(--i) * 0.1s) cubic-bezier(0.16, 1, 0.3, 1);
}

.ts.is-in .ts-item + .ts-item::before { transform: scaleY(1); }

.ts-icon {
  display: grid;
  place-items: center;
  width: max(64px, calc(var(--u) * 106));
  height: max(64px, calc(var(--u) * 104));
  border: 1.5px solid rgba(214, 214, 255, 0.44);
  border-radius: calc(var(--u) * 24);
  background:
    radial-gradient(ellipse 80% 55% at 50% 100%, rgba(99, 102, 241, 0.3), transparent 70%),
    linear-gradient(160deg, #292d58, #2e305f);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    inset 0 -2px 12px rgba(214, 214, 255, 0.28),
    0 0 calc(var(--u) * 34) rgba(99, 102, 241, 0.5);
  color: rgba(214, 214, 255, 0.8);
  animation: ts-float 5.5s ease-in-out infinite;
  animation-delay: calc(var(--i) * -1.6s);
  transition: transform 0.4s cubic-bezier(0.2, 1.4, 0.4, 1), box-shadow 0.4s ease;
}

.ts-icon svg {
  width: 44%;
  height: 44%;
  filter: drop-shadow(0 0 6px rgba(214, 214, 255, 0.48));
}

@keyframes ts-float {
  0%, 100% { translate: 0 0; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -2px 12px rgba(214, 214, 255, 0.28), 0 0 calc(var(--u) * 30) rgba(99, 102, 241, 0.45); }
  50% { translate: 0 -6px; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -2px 12px rgba(214, 214, 255, 0.4), 0 0 calc(var(--u) * 48) rgba(99, 102, 241, 0.75); }
}

.ts-item:hover .ts-icon { transform: scale(1.08) rotate(-4deg); }

.ts-item__title {
  margin: calc(var(--u) * 32) 0 0;
  font-family: 'Manrope', 'Inter', sans-serif;
  font-size: max(17px, calc(var(--u) * 26));
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

.ts-item__desc {
  max-width: 21em;
  margin: calc(var(--u) * 14) 0 0;
  font-size: max(14px, calc(var(--u) * 20));
  line-height: 1.5;
  color: #D4D5EA;
}

.ts-note {
  margin: calc(var(--u) * 78) 16px 0;
  font-size: max(12px, calc(var(--u) * 15));
  line-height: 1.5;
  text-align: center;
  color: rgba(214, 214, 255, 0.8);
}

/* ---------------- Responsive ---------------- */
@container ts (max-width: 760px) {
  .ts-head { padding-top: 56px; }
  .ts-title { margin-top: 14px; font-size: clamp(28px, 7.6vw, 40px); }
  .ts-sub { margin-top: 14px; font-size: 15px; }
  .ts-grid { grid-template-columns: 1fr; gap: 36px; margin: 40px 20px 0; }
  .ts-item + .ts-item::before {
    left: 20%;
    right: 20%;
    top: -18px;
    width: auto;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(214, 214, 255, 0.36), transparent);
  }
  .ts-item__title { margin-top: 18px; }
  .ts-note { margin-top: 40px; }
}

@media (max-width: 760px) {
  .ts-wrap { padding-bottom: 140px; }
}

@media (prefers-reduced-motion: reduce) {
  .ts-comet { display: none; }
}
`;

if (typeof document !== 'undefined' && !document.getElementById('style-TrustSection')) {
  const tag = document.createElement('style');
  tag.id = 'style-TrustSection';
  tag.textContent = TRUST_SECTION_CSS;
  document.head.appendChild(tag);
}
