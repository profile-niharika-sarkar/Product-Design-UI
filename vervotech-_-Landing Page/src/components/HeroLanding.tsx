import React, { useEffect, useRef, useState } from 'react';

import plate from '../assets/hero/hero-plate.webp';
import cardSupplier from '../assets/hero/card-supplier.webp';
import cardHotel from '../assets/hero/card-hotel.webp';
import cardRoom from '../assets/hero/card-room.webp';
import cardProfit from '../assets/hero/card-profit.webp';
import cardDistribution from '../assets/hero/card-distribution.webp';
import logoInntel from '../assets/hero/logo-inntel.png';
import logoPriceTravel from '../assets/hero/logo-pricetravel.png';
import logoVictoria from '../assets/hero/logo-victoria.png';
import logoTravelxp from '../assets/hero/logo-travelxp.png';
import logoWebBeds from '../assets/hero/logo-webbeds.png';

/*
 * Every coordinate below is in the source artwork's pixel space (1672 × 941),
 * so overlays stay locked to the art at any viewport size.
 */
const ART_W = 1672;
const ART_H = 941;

const box = (x: number, y: number, w: number, h: number): React.CSSProperties => ({
  left: `${(x / ART_W) * 100}%`,
  top: `${(y / ART_H) * 100}%`,
  width: `${(w / ART_W) * 100}%`,
  height: `${(h / ART_H) * 100}%`,
});

const CARDS = [
  { id: 'supplier', src: cardSupplier, label: 'Supplier Data', href: '#platform-section', x: 783, y: 128, w: 169, h: 108, depth: 1.2, delay: 0.95 },
  { id: 'hotel', src: cardHotel, label: 'Hotel Mapping', href: '#platform-section', x: 717, y: 262, w: 184, h: 104, depth: 1.6, delay: 1.05 },
  { id: 'room', src: cardRoom, label: 'Room Mapping', href: '#platform-section', x: 768, y: 416, w: 186, h: 103, depth: 1.4, delay: 1.15 },
  { id: 'profit', src: cardProfit, label: 'Profit Maximizer', href: '#platform-section', x: 1439, y: 163, w: 184, h: 120, depth: 1.3, delay: 1.25 },
  { id: 'distribution', src: cardDistribution, label: 'Travel Distribution', href: '#solutions-section', x: 1445, y: 367, w: 198, h: 107, depth: 1.7, delay: 1.35 },
];

const LOGOS = [
  { name: 'INNTEL', src: logoInntel, h: 27 },
  { name: 'PriceTravel', src: logoPriceTravel, h: 27 },
  { name: 'Victoria Travels', src: logoVictoria, h: 44 },
  { name: 'travelxp', src: logoTravelxp, h: 30 },
  { name: 'WebBeds', src: logoWebBeds, h: 28 },
];

// Bright city lights on the globe that twinkle
const CITY_LIGHTS: [number, number, number][] = [
  [1015, 497, 1.4], [1243, 208, 1], [1300, 262, 0.9], [962, 300, 0.8], [1060, 250, 0.8],
  [1332, 418, 0.9], [1213, 170, 0.7], [995, 360, 0.7], [1372, 300, 0.8], [1108, 205, 0.7],
  [1270, 460, 0.7], [1045, 430, 0.8], [1160, 140, 0.6], [1395, 380, 0.6],
];

// Paths traced from the artwork's roads, orbit ring and light streak
const PATHS = {
  orbit: 'M 938 434 C 1030 398 1150 380 1300 356 C 1400 338 1478 312 1506 282',
  streak: 'M -4 174 Q 52 118 138 82',
  roadLow: 'M 572 742 C 660 738 730 733 812 728 C 905 721 1000 711 1098 700',
  roadUp: 'M 735 652 C 770 630 800 612 840 606 C 880 604 905 614 928 622',
  roadUp2: 'M 968 624 C 1010 628 1050 634 1084 642',
  roadRight: 'M 1310 744 C 1480 732 1648 706 1632 648 C 1618 600 1520 584 1440 598',
  roadFar: 'M 1450 612 C 1500 596 1540 580 1585 574',
  linkSupplier: 'M 938 196 C 1000 220 1050 255 1100 300',
  linkHotel: 'M 887 318 C 960 330 1020 340 1085 350',
  linkRoom: 'M 940 470 C 1000 450 1050 425 1100 405',
  linkProfit: 'M 1453 238 C 1390 262 1335 285 1285 305',
  linkDistribution: 'M 1459 420 C 1400 412 1340 405 1285 398',
};

const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => {
    const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return { x: r(1) * ART_W, y: r(2) * 260, s: 0.6 + r(3) * 1.4, d: r(4) * 6, t: 2.5 + r(5) * 4 };
});

const useCountUp = (target: number, delayMs: number, durationMs = 1600) => {
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setValue(0);
    let frame = 0;
    let start = 0;
    const timeout = window.setTimeout(() => {
      const tick = (now: number) => {
        if (!start) start = now;
        const p = Math.min(1, (now - start) / durationMs);
        setValue(Math.round(target * (1 - Math.pow(1 - p, 4))));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delayMs);
    return () => {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [target, delayMs, durationMs]);
  return value;
};

const ArrowRight = () => (
  <svg className="vt-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

interface HeroLandingProps {
  onOpenDemo: () => void;
}

export const HeroLanding: React.FC<HeroLandingProps> = ({ onOpenDemo }) => {
  const heroRef = useRef<HTMLElement>(null);
  const portals = useCountUp(1000, 1500);

  // Pointer parallax: writes --mx / --my (-1…1) on the section, throttled to rAF
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    const loop = () => {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      hero.style.setProperty('--mx', cx.toFixed(4));
      hero.style.setProperty('--my', cy.toFixed(4));
      frame = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      if (!frame) frame = requestAnimationFrame(loop);
    };
    hero.addEventListener('pointermove', onMove, { passive: true });
    hero.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const bookDemo = (e: React.MouseEvent) => {
    const target = document.getElementById('demo-section');
    e.preventDefault();
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    else onOpenDemo();
  };

  return (
    <section
      id="home"
      ref={heroRef}
      className="vt-hero"
      aria-labelledby="vt-hero-title"
      style={{ ['--plate' as string]: `url(${plate})` }}
    >
      {/* ---------- Artwork stage ---------- */}
      <div className="vt-hero__art">
        <div className="vt-stage">
          <div className="vt-stage__parallax vt-depth-1">
            <img className="vt-plate" src={plate} alt="" draggable={false} />
          </div>

          {/* Light & motion effects locked to the artwork */}
          <svg className="vt-fx vt-depth-1" viewBox={`0 0 ${ART_W} ${ART_H}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <radialGradient id="vt-g-dot">
                <stop offset="0" stopColor="#fff" />
                <stop offset="0.35" stopColor="#dcdcff" stopOpacity="0.95" />
                <stop offset="1" stopColor="#875ce9" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="vt-g-glow">
                <stop offset="0" stopColor="#9b9cff" stopOpacity="0.85" />
                <stop offset="0.45" stopColor="#875ce9" stopOpacity="0.35" />
                <stop offset="1" stopColor="#875ce9" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="vt-g-warm">
                <stop offset="0" stopColor="#f0e9ff" stopOpacity="0.75" />
                <stop offset="0.5" stopColor="#9084fc" stopOpacity="0.25" />
                <stop offset="1" stopColor="#6555f7" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="vt-g-fog">
                <stop offset="0" stopColor="#7e7bd8" stopOpacity="0.5" />
                <stop offset="1" stopColor="#4e4aa8" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="vt-g-comet" x1="0" x2="1">
                <stop offset="0" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="1" />
              </linearGradient>
              <clipPath id="vt-clip-globe">
                <circle cx="1150" cy="393" r="284" />
              </clipPath>
              <clipPath id="vt-clip-hex">
                <polygon points="1185,252 1286,300 1286,410 1185,457 1084,410 1084,300" />
              </clipPath>
              <linearGradient id="vt-g-scan" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0" />
                <stop offset="0.5" stopColor="#e3e4ff" stopOpacity="0.55" />
                <stop offset="1" stopColor="rgba(214, 214, 255, 0.8)" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="vt-g-sweep" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* twinkling stars */}
            <g className="vt-stars">
              {STARS.map((s, i) => (
                <circle key={i} cx={s.x} cy={s.y} r={s.s} style={{ animationDelay: `${s.d}s`, animationDuration: `${s.t}s` }} />
              ))}
            </g>

            {/* drifting fog bottom-left */}
            <ellipse className="vt-fog vt-fog--a" cx="190" cy="690" rx="260" ry="70" fill="url(#vt-g-fog)" />
            <ellipse className="vt-fog vt-fog--b" cx="330" cy="735" rx="200" ry="45" fill="url(#vt-g-fog)" />

            {/* globe atmosphere + rotating sheen + scanning latitude */}
            <circle className="vt-globe-halo" cx="1150" cy="393" r="300" fill="url(#vt-g-glow)" />
            <g clipPath="url(#vt-clip-globe)">
              <rect className="vt-globe-scan" x="860" y="80" width="580" height="60" fill="url(#vt-g-scan)" />
              <ellipse className="vt-globe-sheen" cx="1150" cy="393" rx="70" ry="300" fill="url(#vt-g-sweep)" />
            </g>

            {/* city lights */}
            <g className="vt-cities">
              {CITY_LIGHTS.map(([x, y, s], i) => (
                <circle key={i} cx={x} cy={y} r={9 * s} fill="url(#vt-g-dot)" style={{ animationDelay: `${(i * 0.37) % 3.2}s` }} />
              ))}
            </g>

            {/* data links card → core */}
            <g className="vt-links">
              {(['linkSupplier', 'linkHotel', 'linkRoom', 'linkProfit', 'linkDistribution'] as const).map((k, i) => (
                <g key={k}>
                  <path className="vt-link" d={PATHS[k]} pathLength={1} style={{ animationDelay: `${1.6 + i * 0.15}s` }} />
                  <circle r="3.4" fill="url(#vt-g-dot)" className="vt-packet">
                    <animateMotion dur={`${2.6 + (i % 3) * 0.5}s`} begin={`${2 + i * 0.45}s`} repeatCount="indefinite" path={PATHS[k]} keyPoints="0;1" keyTimes="0;1" calcMode="linear" />
                  </circle>
                </g>
              ))}
            </g>

            {/* core hexagon: pulse + scan */}
            <ellipse className="vt-core-glow" cx="1185" cy="355" rx="150" ry="140" fill="url(#vt-g-glow)" />
            <g clipPath="url(#vt-clip-hex)">
              <rect className="vt-core-scan" x="1080" y="230" width="210" height="46" fill="url(#vt-g-scan)" />
            </g>
            <polygon className="vt-core-edge" points="1185,252 1286,300 1286,410 1185,457 1084,410 1084,300" pathLength={1} />

            {/* orbit ring comet */}
            <path className="vt-trail vt-trail--orbit" d={PATHS.orbit} pathLength={1} />
            <circle r="7" fill="url(#vt-g-dot)" className="vt-comet">
              <animateMotion dur="4.8s" begin="1.2s" repeatCount="indefinite" path={PATHS.orbit} />
            </circle>

            {/* top-left light streak */}
            <path className="vt-trail vt-trail--streak" d={PATHS.streak} pathLength={1} />

            {/* hotel glows */}
            <ellipse className="vt-hotel-glow" cx="1290" cy="590" rx="170" ry="90" fill="url(#vt-g-warm)" />
            <ellipse className="vt-hotel-glow vt-hotel-glow--sm" cx="718" cy="688" rx="70" ry="40" fill="url(#vt-g-warm)" style={{ animationDelay: '1.2s' }} />
            <ellipse className="vt-hotel-glow vt-hotel-glow--sm" cx="770" cy="575" rx="55" ry="32" fill="url(#vt-g-warm)" style={{ animationDelay: '2.1s' }} />
            <ellipse className="vt-hotel-glow vt-hotel-glow--sm" cx="920" cy="610" rx="45" ry="26" fill="url(#vt-g-warm)" style={{ animationDelay: '0.6s' }} />
            <ellipse className="vt-hotel-glow vt-hotel-glow--sm" cx="1585" cy="545" rx="60" ry="32" fill="url(#vt-g-warm)" style={{ animationDelay: '1.7s' }} />
            <ellipse className="vt-sign" cx="1294" cy="498" rx="30" ry="12" fill="url(#vt-g-warm)" />

            {/* traffic on the roads */}
            {(
              [
                ['roadLow', 5.5, 0, 4.2],
                ['roadLow', 5.5, 2.75, 3.4],
                ['roadUp', 3.8, 0.8, 3.6],
                ['roadUp2', 2.6, 1.4, 3.2],
                ['roadRight', 6.5, 0.3, 5.2],
                ['roadRight', 6.5, 3.5, 4.4],
                ['roadFar', 3.2, 1, 3],
              ] as const
            ).map(([k, dur, begin, r], i) => (
              <circle key={i} r={r} fill="url(#vt-g-dot)" className="vt-car">
                <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={PATHS[k]} />
              </circle>
            ))}
          </svg>

          {/* Floating feature cards (sprites cut from the artwork) */}
          {CARDS.map((c) => (
            <a
              key={c.id}
              href={c.href}
              className={`vt-card vt-card--${c.id}`}
              style={{ ...box(c.x, c.y, c.w, c.h), ['--depth' as string]: c.depth, ['--in' as string]: `${c.delay}s` }}
              aria-label={`Explore ${c.label}`}
            >
              <span className="vt-card__float">
                <img src={c.src} alt={c.label} draggable={false} />
                <span
                  className="vt-card__shine"
                  aria-hidden="true"
                  style={{ WebkitMaskImage: `url(${c.src})`, maskImage: `url(${c.src})` }}
                />
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* ---------- Copy ---------- */}
      <div className="vt-hero__copy">
        <div className="vt-kicker vt-reveal" style={{ ['--d' as string]: '0.15s' }}>
          <span className="vt-kicker__dash" />
          <span className="vt-kicker__pill">
            ACCOMMODATION <em>CONTENT INTELLIGENCE</em>
          </span>
        </div>

        <h1 id="vt-hero-title" className="vt-title">
          <span className="vt-title__line vt-reveal" style={{ ['--d' as string]: '0.3s' }}>Every Hotel.</span>
          <span className="vt-title__line vt-reveal" style={{ ['--d' as string]: '0.45s' }}>
            One <span className="vt-grad vt-grad--soft">Intelligent</span>
          </span>
          <span className="vt-title__line vt-reveal" style={{ ['--d' as string]: '0.6s' }}>
            <span className="vt-grad vt-grad--deep">Connection.</span>
          </span>
        </h1>

        <p className="vt-sub vt-reveal" style={{ ['--d' as string]: '0.8s' }}>
          Power smarter travel distribution through intelligent hotel and room mapping.
        </p>

        <div className="vt-ctas vt-reveal" style={{ ['--d' as string]: '0.95s' }}>
          <a href="#demo-section" onClick={bookDemo} className="vt-btn vt-btn--primary">
            <span>BOOK A DEMO</span>
            <ArrowRight />
          </a>
          <a href="#platform-section" className="vt-btn vt-btn--ghost">
            <span className="vt-play" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M10 8.2v7.6l6-3.8z" fill="currentColor" />
              </svg>
            </span>
            <span>EXPLORE THE PLATFORM</span>
          </a>
        </div>
      </div>

      {/* ---------- Customer strip ---------- */}
      <div className="vt-strip" aria-labelledby="vt-strip-title">
        <p id="vt-strip-title" className="vt-strip__title">
          <span className="sr-only">1000+</span>
          <span className="vt-strip__num" aria-hidden="true">{portals.toLocaleString('en-US').replace(',', '')}+</span> travel portals
          <br />
          using Vervotech include
        </p>
        <ul className="vt-strip__logos">
          {LOGOS.map((l, i) => (
            <li key={l.name} style={{ ['--i' as string]: i, ['--lh' as string]: l.h }}>
              <img src={l.src} alt={l.name} draggable={false} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Component styles (merged from HeroLanding.css)                           */
/* ------------------------------------------------------------------ */
const HERO_LANDING_CSS = `
/* =====================================================================
   Vervotech hero — pixel-locked recreation of the landing artwork.
   --u is one source-art pixel (art is 1672 × 941) at the current size.
   ===================================================================== */

.vt-hero {
  --bg: #040515;
  --violet: #6366F1;
  --lav: rgba(214, 214, 255, 0.8);
  --sw: min(100cqw, 210cqh);
  --u: calc(var(--sw) / 1672);
  /* --au = artwork unit (positions locked to the art); --u is capped for type/UI */
  --au: calc(var(--sw) / 1672);
  --sh: calc(var(--au) * 941);
  --mx: 0;
  --my: 0;

  position: relative;
  isolation: isolate;
  height: calc(100svh - var(--nav-h));
  min-height: 560px;
  max-height: 1000px;
  overflow: hidden;
  container-type: size;
  background:
    radial-gradient(ellipse 60% 70% at 0% 100%, rgba(46, 48, 95, 0.6), transparent 60%),
    var(--bg);
  font-family: 'Manrope', 'Inter', system-ui, sans-serif;
  color: #fff;
}

/* ---------------- Stage (artwork) ---------------- */
.vt-hero__art {
  position: absolute;
  inset: 0;
  z-index: 1;
}

/* Blurred, stretched copy of the art behind the stage so ultra-wide screens
   have no hard edges where the artwork ends. */
.vt-hero__art::before {
  content: '';
  position: absolute;
  inset: -80px;
  background: var(--plate) center / 100% 100% no-repeat;
  filter: blur(60px) brightness(0.55) saturate(1.2) hue-rotate(-20deg);
  opacity: 0.9;
}

/* shift the violet artwork toward the indigo brand palette */
.vt-stage__parallax,
.vt-card__float {
  filter: hue-rotate(-20deg) saturate(0.95);
}

.vt-stage {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--sw);
  height: var(--sh);
  transform: translate(-50%, -50%);
}

.vt-stage__parallax,
.vt-fx {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.vt-depth-1 {
  translate: calc(var(--mx) * -6px) calc(var(--my) * -4px);
}

.vt-plate {
  display: block;
  width: 100%;
  height: 100%;
  user-select: none;
  -webkit-mask-image:
    linear-gradient(180deg, transparent 0, #000 4%, #000 94%, transparent 100%),
    linear-gradient(90deg, transparent 0, #000 4%, #000 96%, transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(180deg, transparent 0, #000 4%, #000 94%, transparent 100%),
    linear-gradient(90deg, transparent 0, #000 4%, #000 96%, transparent 100%);
  mask-composite: intersect;
  animation: vt-plate-in 1.8s cubic-bezier(0.16, 1, 0.3, 1) both;
  transform-origin: 69% 45%;
}

@keyframes vt-plate-in {
  from { opacity: 0; transform: scale(1.06); filter: blur(8px) brightness(0.6); }
  to { opacity: 1; transform: none; filter: none; }
}

/* ---------------- SVG light effects ---------------- */
.vt-fx {
  pointer-events: none;
  mix-blend-mode: screen;
  overflow: visible;
  animation: vt-fade 1.4s 0.6s ease both;
}

.vt-fx * {
  transform-box: fill-box;
  transform-origin: center;
}

@keyframes vt-fade { from { opacity: 0; } to { opacity: 1; } }

.vt-stars circle {
  fill: #e6e7ff;
  animation: vt-twinkle 4s ease-in-out infinite;
}

@keyframes vt-twinkle {
  0%, 100% { opacity: 0.12; }
  50% { opacity: 0.85; }
}

.vt-fog { animation: vt-drift 14s ease-in-out infinite alternate; opacity: 0.55; }
.vt-fog--b { animation-duration: 18s; animation-direction: alternate-reverse; }

@keyframes vt-drift {
  from { transform: translateX(-30px) scaleX(0.95); opacity: 0.35; }
  to { transform: translateX(40px) scaleX(1.08); opacity: 0.7; }
}

.vt-globe-halo { animation: vt-breathe 5s ease-in-out infinite; }

@keyframes vt-breathe {
  0%, 100% { opacity: 0.16; transform: scale(0.98); }
  50% { opacity: 0.36; transform: scale(1.03); }
}

.vt-globe-scan {
  opacity: 0.5;
  animation: vt-scan-globe 7s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}

@keyframes vt-scan-globe {
  0% { transform: translateY(0); opacity: 0; }
  10% { opacity: 0.55; }
  85% { opacity: 0.45; }
  100% { transform: translateY(560px); opacity: 0; }
}

.vt-globe-sheen {
  opacity: 0.35;
  animation: vt-sheen 9s ease-in-out infinite;
}

@keyframes vt-sheen {
  0% { transform: translateX(-360px) skewX(-18deg); }
  55%, 100% { transform: translateX(360px) skewX(-18deg); }
}

.vt-cities circle { animation: vt-city 3.2s ease-in-out infinite; }

@keyframes vt-city {
  0%, 100% { opacity: 0.25; transform: scale(0.6); }
  50% { opacity: 1; transform: scale(1.25); }
}

.vt-link {
  fill: none;
  stroke: #a6a9ff;
  stroke-width: 1.3;
  stroke-dasharray: 0.018 0.022;
  opacity: 0;
  animation: vt-link-in 0.9s ease forwards, vt-dash 2.4s linear infinite;
}

@keyframes vt-link-in { to { opacity: 0.45; } }
@keyframes vt-dash { to { stroke-dashoffset: -0.4; } }

.vt-core-glow { animation: vt-core 3.6s ease-in-out infinite; }

@keyframes vt-core {
  0%, 100% { opacity: 0.3; transform: scale(0.94); }
  50% { opacity: 0.75; transform: scale(1.06); }
}

.vt-core-scan { animation: vt-core-scan 4.2s cubic-bezier(0.45, 0, 0.55, 1) infinite; }

@keyframes vt-core-scan {
  0% { transform: translateY(0); opacity: 0; }
  15% { opacity: 0.8; }
  80% { opacity: 0.6; }
  100% { transform: translateY(230px); opacity: 0; }
}

.vt-core-edge {
  fill: none;
  stroke: #e9e9ff;
  stroke-width: 2.4;
  stroke-linejoin: round;
  stroke-dasharray: 0.14 0.86;
  animation: vt-run 3.4s linear infinite;
  opacity: 0.85;
}

@keyframes vt-run { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }

.vt-trail {
  fill: none;
  stroke: #ededff;
  stroke-linecap: round;
}

.vt-trail--orbit {
  stroke-width: 3;
  stroke-dasharray: 0.12 0.88;
  animation: vt-run 4.8s 1.2s linear infinite backwards;
}

.vt-trail--streak {
  stroke-width: 2.6;
  stroke-dasharray: 0.35 0.65;
  animation: vt-run 3.8s linear infinite;
}

.vt-hotel-glow { animation: vt-glow 4.5s ease-in-out infinite; }
.vt-hotel-glow--sm { animation-duration: 3.4s; }

@keyframes vt-glow {
  0%, 100% { opacity: 0.18; }
  50% { opacity: 0.55; }
}

/* gentle glow (no flashing — WCAG 2.3.1) */
.vt-sign { animation: vt-glow 3.8s ease-in-out infinite; }

/* ---------------- Floating cards ---------------- */
.vt-card {
  position: absolute;
  z-index: 2;
  display: block;
  translate: calc(var(--mx) * var(--depth) * -10px) calc(var(--my) * var(--depth) * -7px);
  animation: vt-card-in 1s var(--in) cubic-bezier(0.2, 1.3, 0.4, 1) both;
  border-radius: 14%;
  outline-offset: 2px;
}

@keyframes vt-card-in {
  from { opacity: 0; transform: translateY(26px) scale(0.86); filter: blur(6px); }
  to { opacity: 1; transform: none; filter: none; }
}

.vt-card__float {
  position: absolute;
  inset: 0;
  display: block;
  animation: vt-float 6s ease-in-out infinite;
  animation-delay: calc(var(--in) * -3);
  transition: transform 0.35s cubic-bezier(0.2, 1, 0.3, 1), filter 0.35s ease;
}

.vt-card--hotel .vt-card__float { animation-duration: 6.8s; }
.vt-card--room .vt-card__float { animation-duration: 5.4s; }
.vt-card--profit .vt-card__float { animation-duration: 7.2s; }
.vt-card--distribution .vt-card__float { animation-duration: 5.9s; }

@keyframes vt-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-5.5%) rotate(-0.6deg); }
}

.vt-card img {
  display: block;
  width: 100%;
  height: 100%;
  user-select: none;
  transition: filter 0.35s ease, transform 0.35s cubic-bezier(0.2, 1, 0.3, 1);
}

.vt-card__shine {
  position: absolute;
  inset: 0;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  background: linear-gradient(105deg, transparent 35%, rgba(255, 255, 255, 0.55) 50%, transparent 65%) no-repeat;
  background-size: 250% 100%;
  background-position: 160% 0;
  mix-blend-mode: overlay;
  animation: vt-shine 7s ease-in-out infinite;
  animation-delay: calc(var(--in) * 2.2);
  pointer-events: none;
}

@keyframes vt-shine {
  0%, 70% { background-position: 160% 0; }
  100% { background-position: -60% 0; }
}

.vt-card:hover img,
.vt-card:focus-visible img {
  transform: translateY(-6%) scale(1.06);
  filter: brightness(1.22) drop-shadow(0 0 14px rgba(135, 92, 233, 0.85));
}

/* ---------------- Copy ---------------- */
.vt-hero__copy {
  --u: min(calc(var(--sw) / 1672), 0.8px);
  position: absolute;
  z-index: 3;
  left: max(20px, calc((100cqw - var(--sw)) / 2 + var(--au) * 143));
  top: calc((100cqh - var(--sh)) / 2 + var(--au) * 386);
  width: calc(var(--u) * 600);
  transform: translateY(-50%);
}

.vt-reveal {
  animation: vt-reveal 1s var(--d, 0s) cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes vt-reveal {
  from { opacity: 0; transform: translateY(28px); filter: blur(8px); }
  to { opacity: 1; transform: none; filter: none; }
}

.vt-kicker {
  display: flex;
  align-items: center;
  gap: calc(var(--u) * 15);
}

.vt-kicker__dash {
  width: calc(var(--u) * 39);
  height: max(1.5px, calc(var(--u) * 2.4));
  border-radius: 2px;
  background: linear-gradient(90deg, #6c71ff, rgba(214, 214, 255, 0.8));
  box-shadow: 0 0 10px rgba(108, 113, 255, 0.8);
  transform-origin: left;
  animation: vt-dash-grow 1.1s 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes vt-dash-grow { from { transform: scaleX(0); } to { transform: none; } }

.vt-kicker__pill {
  display: inline-flex;
  align-items: center;
  height: calc(var(--u) * 36);
  padding: 0 calc(var(--u) * 18);
  border: 1px solid rgba(214, 214, 255, 0.336);
  border-radius: 999px;
  background: rgba(22, 24, 66, 0.35);
  box-shadow: inset 0 0 calc(var(--u) * 14) rgba(108, 113, 255, 0.12);
  font-size: calc(var(--u) * 13.5);
  font-weight: 600;
  letter-spacing: 0.21em;
  white-space: nowrap;
  color: #edeeff;
}

.vt-kicker__pill em {
  margin-left: 0.4em;
  font-style: normal;
  color: #b8baff;
}

.vt-title {
  margin: calc(var(--u) * 26) 0 0;
  font-family: 'Manrope', 'Inter', system-ui, sans-serif;
  font-size: calc(var(--u) * 76);
  font-weight: 700;
  line-height: calc(var(--u) * 71);
  letter-spacing: -0.03em;
  color: #fff;
}

.vt-title__line {
  display: block;
  white-space: nowrap;
}

.vt-grad {
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
  background-size: 220% 100%;
  animation: vt-grad-shift 8s ease-in-out infinite alternate;
}

.vt-grad--soft {
  background-image: linear-gradient(90deg, #f2f2ff 0%, #d0d0ff 35%, #b5b6ff 60%, #f2f2ff 85%, #d0d0ff 100%);
}

.vt-grad--deep {
  background-image: linear-gradient(90deg, #e4e4ff 0%, #b0b0ff 30%, #7b7cff 60%, #b0b0ff 80%, #e4e4ff 100%);
}

@keyframes vt-grad-shift {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}

.vt-sub {
  max-width: calc(var(--u) * 450);
  margin: calc(var(--u) * 34) 0 0;
  font-family: 'Inter', system-ui, sans-serif;
  font-size: calc(var(--u) * 21.5);
  line-height: calc(var(--u) * 30);
  color: #d2d3e9;
}

.vt-ctas {
  display: flex;
  flex-wrap: wrap;
  gap: calc(var(--u) * 28);
  margin-top: calc(var(--u) * 33);
}

.vt-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--u) * 10);
  height: calc(var(--u) * 61);
  border-radius: calc(var(--u) * 15);
  font-family: 'Inter', system-ui, sans-serif;
  font-size: calc(var(--u) * 17);
  font-weight: 600;
  letter-spacing: 0.015em;
  color: #fff;
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  transition: transform 0.3s cubic-bezier(0.2, 1, 0.3, 1), box-shadow 0.3s ease, background 0.3s ease, border-color 0.3s ease;
}

.vt-btn--primary {
  width: calc(var(--u) * 217);
  border: 1px solid rgba(214, 214, 255, 0.44);
  background: #6366F1;
  box-shadow:
    0 0 calc(var(--u) * 28) rgba(135, 92, 233, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
  animation: vt-pulse 3.2s ease-in-out infinite;
}

.vt-btn--primary::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 30%, rgba(255, 255, 255, 0.45) 50%, transparent 70%);
  transform: translateX(-120%);
  animation: vt-btn-shine 4.5s 2.2s ease-in-out infinite;
}

@keyframes vt-btn-shine {
  0% { transform: translateX(-120%); }
  35%, 100% { transform: translateX(120%); }
}

@keyframes vt-pulse {
  0%, 100% { box-shadow: 0 0 calc(var(--u) * 22) rgba(135, 92, 233, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.35); }
  50% { box-shadow: 0 0 calc(var(--u) * 40) rgba(135, 92, 233, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.35); }
}

.vt-btn--primary:hover {
  transform: translateY(-2px);
  background: #6463d7;
}

.vt-btn--ghost {
  width: calc(var(--u) * 287);
  border: 1.5px solid rgba(214, 214, 255, 0.4);
  background: rgba(46, 48, 95, 0.45);
  backdrop-filter: blur(6px);
}

.vt-btn--ghost:hover {
  transform: translateY(-2px);
  border-color: rgba(214, 214, 255, 0.64);
  background: rgba(50, 53, 140, 0.35);
}

.vt-arrow {
  width: calc(var(--u) * 19);
  height: calc(var(--u) * 19);
  transition: transform 0.3s ease;
}

.vt-btn:hover .vt-arrow { transform: translateX(4px); }

.vt-play {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: calc(var(--u) * 25);
  height: calc(var(--u) * 25);
}

.vt-play svg { width: 100%; height: 100%; }

.vt-play::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.6);
  animation: vt-ping 2.6s ease-out infinite;
}

@keyframes vt-ping {
  0% { transform: scale(1); opacity: 0.7; }
  80%, 100% { transform: scale(1.9); opacity: 0; }
}

/* ---------------- Customer strip ---------------- */
.vt-strip {
  --u: min(calc(var(--sw) / 1672), 0.8px);
  position: absolute;
  z-index: 3;
  left: max(16px, calc((100cqw - var(--sw)) / 2 + var(--au) * 70));
  right: max(16px, calc((100cqw - var(--sw)) / 2 + var(--au) * 69));
  bottom: max(14px, calc((100cqh - var(--sh)) / 2 + var(--au) * 40));
  height: calc(var(--u) * 127);
  display: grid;
  grid-template-columns: calc(var(--u) * 397) 1fr;
  align-items: center;
  border: 1px solid #2D313E;
  border-radius: calc(var(--u) * 24);
  background:
    linear-gradient(100deg, rgba(46, 48, 95, 0.82), rgba(46, 48, 95, 0.62) 45%, rgba(46, 48, 95, 0.8));
  backdrop-filter: blur(16px) saturate(130%);
  -webkit-backdrop-filter: blur(16px) saturate(130%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    inset 0 0 calc(var(--u) * 40) rgba(92, 99, 255, 0.12),
    0 24px 60px rgba(3, 4, 18, 0.45);
  overflow: hidden;
  animation: vt-strip-in 1.1s 1.1s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.vt-strip::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(200, 201, 255, 0.9) 50%, transparent 100%) no-repeat;
  background-size: 30% 100%;
  background-position: -40% 0;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  animation: vt-border-run 6s 2.4s ease-in-out infinite;
  pointer-events: none;
}

@keyframes vt-border-run {
  0% { background-position: -40% 0; }
  60%, 100% { background-position: 140% 0; }
}

@keyframes vt-strip-in {
  from { opacity: 0; transform: translateY(40px); }
  to { opacity: 1; transform: none; }
}

.vt-strip__title {
  margin: 0;
  padding-left: calc(var(--u) * 55);
  font-family: 'Inter', system-ui, sans-serif;
  font-size: calc(var(--u) * 24);
  line-height: calc(var(--u) * 33);
  font-weight: 500;
  color: #f1f1ff;
}

.vt-strip__num {
  font-family: 'Manrope', 'Inter', sans-serif;
  font-size: calc(var(--u) * 35);
  font-weight: 800;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  background: linear-gradient(90deg, #bbb8ff, #7e7bff);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.vt-strip__logos {
  display: grid;
  grid-template-columns: 229fr 244fr 245fr 193fr 225fr;
  height: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.vt-strip__logos li {
  position: relative;
  display: grid;
  place-items: center;
  animation: vt-logo-in 0.8s calc(1.5s + var(--i) * 0.12s) cubic-bezier(0.16, 1, 0.3, 1) both;
}

.vt-strip__logos li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  height: calc(var(--u) * 62);
  width: 1px;
  transform: translateY(-50%);
  background: linear-gradient(180deg, transparent, rgba(214, 214, 255, 0.28), transparent);
}

.vt-strip__logos img {
  height: calc(var(--u) * var(--lh));
  width: auto;
  max-width: 78%;
  object-fit: contain;
  opacity: 0.94;
  transition: transform 0.35s cubic-bezier(0.2, 1, 0.3, 1), filter 0.35s ease, opacity 0.35s ease;
}

.vt-strip__logos li:hover img {
  opacity: 1;
  transform: translateY(-3px) scale(1.06);
  filter: drop-shadow(0 0 10px rgba(214, 214, 255, 0.64));
}

@keyframes vt-logo-in {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
}

/* =====================================================================
   Stacked layout: phones, tablets & near-square windows
   ===================================================================== */
@media (max-width: 899px), (max-aspect-ratio: 13/10) {
  .vt-hero {
    --u: min(0.62vw, 0.85px);
    height: auto;
    min-height: 0;
    max-height: none;
    container-type: normal;
    display: flex;
    flex-direction: column;
    padding: 28px 0 20px;
  }

  .vt-hero__copy {
    position: relative;
    left: auto;
    top: auto;
    order: 1;
    width: auto;
    padding: 0 20px;
    transform: none;
    --u: clamp(0.5px, 0.135vw + 0.33px, 0.95px);
  }

  .vt-kicker__pill { font-size: clamp(9px, 2.3vw, 12px); height: clamp(26px, 6vw, 32px); padding: 0 12px; letter-spacing: 0.16em; }
  .vt-kicker__dash { width: 26px; height: 2px; }
  .vt-title { font-size: clamp(34px, 7.6vw, 54px); line-height: 1.06; margin-top: 18px; }
  .vt-title__line { white-space: normal; }
  .vt-sub { font-size: clamp(15px, 2.6vw, 18px); line-height: 1.55; max-width: 30em; margin-top: 16px; }
  .vt-ctas { gap: 12px; margin-top: 24px; }
  .vt-btn { height: 52px; font-size: 14px; border-radius: 13px; gap: 8px; }
  .vt-btn--primary { width: auto; padding: 0 22px; }
  .vt-btn--ghost { width: auto; padding: 0 20px; }
  .vt-arrow { width: 17px; height: 17px; }
  .vt-play { width: 22px; height: 22px; }

  .vt-hero__art {
    position: relative;
    inset: auto;
    order: 2;
    width: 100%;
    aspect-ratio: 1 / 0.68;
    margin-top: 8px;
    overflow: hidden;
  }

  .vt-stage {
    left: -60%;
    top: 0;
    width: 160%;
    height: auto;
    aspect-ratio: 1672 / 941;
    margin-top: -9%;
    transform: none;
  }

  .vt-strip {
    position: relative;
    order: 3;
    left: auto;
    right: auto;
    bottom: auto;
    height: auto;
    margin: 4px 16px 0;
    display: block;
    border-radius: 18px;
    padding: 18px 8px 6px;
  }

  .vt-strip__title {
    padding: 0 12px 10px;
    text-align: center;
    font-size: 16px;
    line-height: 1.4;
  }

  .vt-strip__num { font-size: 24px; }

  .vt-strip__logos {
    grid-template-columns: repeat(2, 1fr);
    height: auto;
  }

  .vt-strip__logos li {
    min-height: 58px;
    border-top: 1px solid #2D313E;
  }

  .vt-strip__logos li::before { display: none; }
  .vt-strip__logos li:last-child { grid-column: 1 / -1; }
  .vt-strip__logos img { height: calc(var(--lh) * 0.82px); }
}

@media (min-width: 600px) and (max-width: 899px), (min-width: 600px) and (max-aspect-ratio: 13/10) {
  .vt-strip__logos { grid-template-columns: repeat(5, 1fr); }
  .vt-strip__logos li:last-child { grid-column: auto; }
  .vt-strip__logos img { height: calc(var(--lh) * 0.7px); max-width: 84%; }
}

/* ---------------- Reduced motion ---------------- */
@media (prefers-reduced-motion: reduce) {
  .vt-car,
  .vt-packet,
  .vt-comet,
  .vt-globe-scan,
  .vt-globe-sheen,
  .vt-core-scan,
  .vt-trail { display: none; }

  .vt-depth-1,
  .vt-card { translate: none; }
}
`;

if (typeof document !== 'undefined' && !document.getElementById('style-HeroLanding')) {
  const tag = document.createElement('style');
  tag.id = 'style-HeroLanding';
  tag.textContent = HERO_LANDING_CSS;
  document.head.appendChild(tag);
}
