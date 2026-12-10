import { MotionConfig, useReducedMotion } from 'framer-motion';
import { createContext, useContext, useEffect, type ReactNode } from 'react';

/** True when motion should be minimised, following the OS reduced-motion setting. */
const MotionContext = createContext(false);
const LEGACY_KEY = 'retailmind.motion';

/**
 * Wraps the app in Framer Motion's MotionConfig so every motion component
 * honours prefers-reduced-motion. With reduced motion, transforms are skipped
 * and only opacity fades remain.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion() ?? false;

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  }, [reduced]);

  useEffect(() => {
    // An earlier in-app override was stored here; it no longer has a control, so drop it.
    try {
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      /* storage unavailable */
    }
  }, []);

  return (
    <MotionContext.Provider value={reduced}>
      <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>
    </MotionContext.Provider>
  );
}

/** For non-Framer animations (Recharts, counters): whether to animate at all. */
export function useAnimationsEnabled() {
  return !useContext(MotionContext);
}
