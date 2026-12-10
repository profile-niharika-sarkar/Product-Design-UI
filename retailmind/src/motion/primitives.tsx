import { animate, motion, useInView, type HTMLMotionProps } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { duration, ease, fadeUp, stagger } from './tokens.ts';
import { useAnimationsEnabled } from './MotionProvider.tsx';

/**
 * Animated number. The displayed text interpolates from the previously shown
 * value to the new one; the value itself is never altered. Screen readers get
 * the final formatted value immediately via aria-label.
 */
export function AnimatedNumber({
  value,
  format,
  className,
  durationS = duration.data,
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
  durationS?: number;
}) {
  const enabled = useAnimationsEnabled();
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = shown.current ?? (enabled ? 0 : value);
    if (!enabled || from === value) {
      el.textContent = format(value);
      shown.current = value;
      return;
    }
    const controls = animate(from, value, {
      duration: durationS,
      ease: ease.out,
      onUpdate: (v) => {
        el.textContent = format(v);
        shown.current = v;
      },
      onComplete: () => {
        el.textContent = format(value);
        shown.current = value;
      },
    });
    return () => controls.stop();
  }, [value, enabled, format, durationS]);

  return (
    // Text is written imperatively so React never fights the tween over the text node.
    <span ref={ref} className={className} aria-label={format(value)} role="img" />
  );
}

/** Staggered container: children using <StaggerItem> enter in sequence. */
export function Stagger({ children, step = 0.05, delay = 0, className, ...rest }: { step?: number; delay?: number } & HTMLMotionProps<'div'>) {
  return (
    <motion.div variants={stagger(step, delay)} initial="hidden" animate="show" className={className} {...rest}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className, ...rest }: HTMLMotionProps<'div'>) {
  return (
    <motion.div variants={fadeUp} className={className} {...rest}>
      {children}
    </motion.div>
  );
}

/** Scroll-triggered reveal, used sparingly on the landing page. Content is visible without JS-driven motion. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 16 }}
      animate={inView ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: duration.dashboard, ease: ease.out, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Page wrapper used by the router outlet. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: duration.page, ease: ease.out }}
    >
      {children}
    </motion.div>
  );
}

/** Briefly highlights its children when `trigger` changes, e.g. after a stock update. */
export function Flash({ trigger, children, className }: { trigger: unknown; children: ReactNode; className?: string }) {
  const [key, setKey] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setKey((k) => k + 1);
  }, [trigger]);
  return (
    <span className={`relative inline-flex ${className ?? ''}`}>
      {key > 0 && (
        <motion.span
          key={key}
          aria-hidden
          className="absolute -inset-x-1.5 -inset-y-0.5 rounded-md bg-accent/25"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: ease.out }}
        />
      )}
      <span className="relative">{children}</span>
    </span>
  );
}
