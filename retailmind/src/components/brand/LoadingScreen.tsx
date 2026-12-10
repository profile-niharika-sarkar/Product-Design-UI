import { motion } from 'framer-motion';
import { LogoMark } from './Logo.tsx';
import { duration, ease } from '@/motion/tokens.ts';

export interface BootStep {
  label: string;
  done: boolean;
}

/**
 * Initial loading experience. Progress reflects real boot steps only:
 * the bar moves when a step completes and the screen leaves as soon as
 * the last one does. There is no minimum display time.
 */
export function LoadingScreen({ steps, error, onRetry }: { steps: BootStep[]; error?: string | null; onRetry?: () => void }) {
  const done = steps.filter((s) => s.done).length;
  const current = steps.find((s) => !s.done);
  return (
    <motion.div
      className="fixed inset-0 z-[80] grid place-items-center bg-ink text-white"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: duration.page, ease: ease.out } }}
      role="status"
      aria-live="polite"
      aria-label={error ? 'RetailMind failed to load' : `Loading RetailMind: ${current?.label ?? 'ready'}`}
    >
      <div className="flex w-72 flex-col items-center text-center">
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease: ease.out }}>
          <LogoMark className="size-14" animate />
        </motion.div>
        <motion.p
          className="mt-5 font-display text-xl font-bold tracking-tight"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: ease.out, delay: 0.2 }}
        >
          RetailMind
        </motion.p>
        <motion.p
          className="mt-1 text-sm text-white/60"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.35 }}
        >
          Make every retail decision smarter.
        </motion.p>
        {error ? (
          <div className="mt-8 text-sm">
            <p className="text-white/80">{error}</p>
            {onRetry && (
              <button onClick={onRetry} className="mt-3 rounded-md bg-white/10 px-3 py-1.5 font-medium hover:bg-white/20">
                Try again
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 w-full">
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full origin-left rounded-full bg-accent"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: (done + 0.35) / (steps.length + 0.35) }}
                transition={{ duration: 0.35, ease: ease.out }}
              />
            </div>
            <p className="mt-3 text-xs text-white/50">{current?.label ?? 'Ready'}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
