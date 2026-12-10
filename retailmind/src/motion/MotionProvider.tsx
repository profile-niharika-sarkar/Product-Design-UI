import { MotionConfig, useReducedMotion } from 'framer-motion';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type MotionPreference = 'system' | 'reduced' | 'full';

interface MotionContextValue {
  preference: MotionPreference;
  setPreference: (p: MotionPreference) => void;
  /** True when motion should be minimised (OS setting or in-app preference). */
  reduced: boolean;
}

const MotionContext = createContext<MotionContextValue>({ preference: 'system', setPreference: () => {}, reduced: false });
const KEY = 'retailmind.motion';

function readPreference(): MotionPreference {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'reduced' || v === 'full' ? v : 'system';
  } catch {
    return 'system';
  }
}

/**
 * Wraps the app in Framer Motion's MotionConfig so every motion component
 * honours prefers-reduced-motion, plus an in-app override in Settings.
 * With reduced motion, transforms are skipped and only opacity fades remain.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<MotionPreference>(readPreference);
  const systemReduced = useReducedMotion() ?? false;
  const reduced = preference === 'reduced' || (preference === 'system' && systemReduced);

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  }, [reduced]);

  const value = useMemo(
    () => ({
      preference,
      reduced,
      setPreference: (p: MotionPreference) => {
        setPreferenceState(p);
        try {
          localStorage.setItem(KEY, p);
        } catch {
          /* storage unavailable: keep in memory */
        }
      },
    }),
    [preference, reduced],
  );

  return (
    <MotionContext.Provider value={value}>
      <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>
    </MotionContext.Provider>
  );
}

export function useMotionPreference() {
  return useContext(MotionContext);
}

/** For non-Framer animations (Recharts, counters): whether to animate at all. */
export function useAnimationsEnabled() {
  return !useContext(MotionContext).reduced;
}
