import { motion } from 'framer-motion';
import { cn } from '@/lib/cn.ts';
import { ease } from '@/motion/tokens.ts';
import { color } from '@/theme/colors.ts';

/** RetailMind mark: an "R" whose leg resolves into an upward decision path. */
export function LogoMark({ className, animate = false, tone = 'dark' }: { className?: string; animate?: boolean; tone?: 'dark' | 'light' }) {
  const draw = animate
    ? { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 0.9, ease: ease.inOut, delay: 0.15 } }
    : {};
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden>
      {/* Midnight tile with a lime stroke on light backgrounds; lime tile with a midnight stroke on dark ones. */}
      <rect width="32" height="32" rx="8" fill={tone === 'dark' ? color.midnight : color.lime} />
      <motion.path
        d="M9 22V10h7.5a4 4 0 0 1 0 8H13m3 0 5 4"
        fill="none"
        stroke={tone === 'dark' ? color.lime : color.midnight}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...draw}
      />
    </svg>
  );
}

export function Logo({ className, collapsed = false, tone = 'dark' }: { className?: string; collapsed?: boolean; tone?: 'dark' | 'light' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark tone={tone === 'light' ? 'light' : 'dark'} />
      {!collapsed && (
        <span className={cn('font-display text-[17px] font-bold tracking-tight', tone === 'light' ? 'text-white' : 'text-ink')}>
          RetailMind
        </span>
      )}
    </span>
  );
}
