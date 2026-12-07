import React, { useEffect, useId, useRef, useState } from 'react';
import { NavRoute } from '../types';
import logo from '../assets/vervotech-logo.png';

interface NavbarProps {
  onOpenDemo: () => void;
  onNavigate?: (route: NavRoute) => void;
  currentRoute?: NavRoute;
}

const EXPLORE_LINKS = [
  { label: 'The fragmented world', target: 'problem-section' },
  { label: 'Intelligence core', target: 'engine-section' },
  { label: 'Platform architecture', target: 'platform-section' },
  { label: 'Solutions', target: 'solutions-section' },
  { label: 'Capabilities', target: 'capabilities-section' },
  { label: 'FAQ', target: 'faq-section' },
];

export const Navbar: React.FC<NavbarProps> = ({ onOpenDemo, onNavigate, currentRoute = 'home' }) => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // close the Explore menu on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const goTo = (id: string) => {
    const scroll = () => {
      const el = document.getElementById(id);
      if (!el) return false;
      el.scrollIntoView({ behavior: 'smooth' });
      el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
      return true;
    };
    if (!scroll() && onNavigate) {
      onNavigate('home');
      window.setTimeout(scroll, 450);
    }
  };

  const bookDemo = () => {
    if (currentRoute === 'home' && document.getElementById('demo-section')) goTo('demo-section');
    else onOpenDemo();
  };

  return (
    <header className={`vt-nav${scrolled ? ' is-scrolled' : ''}`}>
      <div className="vt-nav__inner">
        <a
          href="#home"
          className="vt-nav__brand"
          onClick={(e) => {
            if (onNavigate && currentRoute !== 'home') {
              e.preventDefault();
              onNavigate('home');
            }
          }}
        >
          <img src={logo} alt="Vervotech, a Juniper Group CSI company — home" className="vt-nav__logo" width={640} height={193} />
        </a>

        <nav className="vt-nav__links" aria-label="Primary">
          <div className="vt-nav__menu" ref={wrapRef}>
            <button
              ref={buttonRef}
              type="button"
              className="vt-nav__explore"
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => setOpen((v) => !v)}
            >
              <span className="vt-nav__explore-text">Explore</span>
              <svg className="vt-nav__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
              <svg className="vt-nav__burger" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <ul id={menuId} className="vt-nav__dropdown" hidden={!open}>
              {EXPLORE_LINKS.map((l) => (
                <li key={l.target}>
                  <a
                    href={`#${l.target}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setOpen(false);
                      goTo(l.target);
                    }}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <button type="button" onClick={bookDemo} className="vt-nav__cta">
            <span>BOOK A DEMO</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </nav>
      </div>
    </header>
  );
};
