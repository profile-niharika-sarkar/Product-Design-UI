import type { Transition, Variants } from 'framer-motion';

/**
 * Motion tokens. One source for every duration and curve in the app.
 * See docs/MOTION.md for when to use each one.
 */
export const ease = {
  out: [0.22, 1, 0.36, 1] as const, // entrances
  inOut: [0.65, 0, 0.35, 1] as const, // state transitions
  in: [0.4, 0, 1, 1] as const, // exits
};

export const duration = {
  button: 0.15, // 120–180ms
  card: 0.2, // 180–220ms
  dropdown: 0.18, // 150–200ms
  modal: 0.24, // 200–280ms
  page: 0.3, // 250–350ms
  dashboard: 0.5, // 400–650ms
  chart: 0.8, // 600–900ms
  data: 0.55, // 400–700ms
} as const;

/** Milliseconds, for Recharts animationDuration props. */
export const chartMs = Math.round(duration.chart * 1000);
export const dataMs = Math.round(duration.data * 1000);

export const t = {
  card: { duration: duration.card, ease: ease.out } satisfies Transition,
  dropdown: { duration: duration.dropdown, ease: ease.out } satisfies Transition,
  modal: { duration: duration.modal, ease: ease.out } satisfies Transition,
  page: { duration: duration.page, ease: ease.out } satisfies Transition,
  data: { duration: duration.data, ease: ease.inOut } satisfies Transition,
  /** Layout morphs such as the active nav indicator. Critically damped: no bounce. */
  layout: { type: 'spring', stiffness: 520, damping: 44, mass: 0.9 } satisfies Transition,
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: duration.dashboard, ease: ease.out } },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: duration.page, ease: ease.out } },
};

/** Parent for staggered children. Stagger total stays under ~400ms so content never waits on motion. */
export const stagger = (step = 0.05, delayChildren = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: step, delayChildren } },
});
