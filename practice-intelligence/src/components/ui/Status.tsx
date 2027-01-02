import {
  Circle,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CirclePause,
  Info,
  Lock,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Scene } from '@/art/Scene';
import type { SceneName } from '@/art/scenes';
import type { Level } from '@/types';
import { cx } from '@/utils/cx';

export type Tone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, string> = {
  neutral: 'bg-raised text-muted',
  accent: 'bg-accent/12 text-accent-text',
  info: 'bg-info/12 text-info-text',
  success: 'bg-success/12 text-success-text',
  warning: 'bg-warning/12 text-warning-text',
  danger: 'bg-danger/12 text-danger-text',
};

export function Badge({ tone = 'neutral', icon: Icon, children }: { tone?: Tone; icon?: LucideIcon; children: ReactNode }) {
  return (
    <span className={cx('inline-flex h-6 shrink-0 items-center gap-1.5 rounded-sm px-2 text-caption font-medium whitespace-nowrap', tones[tone])}>
      {Icon && <Icon aria-hidden size={14} />}
      {children}
    </span>
  );
}

export type ProgressState = 'not-started' | 'in-progress' | 'completed' | 'unfinished' | 'failed' | 'locked' | 'preview';

/** One vocabulary for lessons, challenges and tasks. Each state has its own shape as well as colour. */
const states: Record<ProgressState, { label: string; tone: Tone; icon: LucideIcon }> = {
  'not-started': { label: 'Not started', tone: 'neutral', icon: Circle },
  'in-progress': { label: 'In progress', tone: 'info', icon: CircleDot },
  completed: { label: 'Completed', tone: 'success', icon: CircleCheck },
  unfinished: { label: 'Unfinished', tone: 'warning', icon: CirclePause },
  failed: { label: 'Not passed', tone: 'danger', icon: CircleAlert },
  locked: { label: 'Locked', tone: 'neutral', icon: Lock },
  preview: { label: 'Preview', tone: 'neutral', icon: CircleDashed },
};

export function StatusBadge({ state }: { state: ProgressState }) {
  const { label, tone, icon } = states[state];
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  );
}

/** Difficulty as 1 to 3 filled bars plus a word. Not coloured: hard is not the same as bad. */
export function DifficultyBadge({ level }: { level: Level }) {
  const filled = { beginner: 1, intermediate: 2, advanced: 3 }[level];
  return (
    <span className="inline-flex h-6 items-center gap-2 text-caption font-medium text-muted">
      <span aria-hidden className="flex items-end gap-0.5">
        {[1, 2, 3].map((bar) => (
          <span key={bar} style={{ height: 4 + bar * 2 }} className={cx('w-1 rounded-sm', bar <= filled ? 'bg-ink' : 'bg-control')} />
        ))}
      </span>
      <span className="capitalize">{level}</span>
    </span>
  );
}

const fills: Record<Exclude<Tone, 'neutral'>, string> = {
  accent: 'bg-accent',
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

interface ProgressBarProps {
  label: string;
  value: number;
  max?: number;
  /** Overrides the percentage, for example "4 of 9 lessons". */
  valueText?: string;
  tone?: Exclude<Tone, 'neutral'>;
}

export function ProgressBar({ label, value, max = 100, valueText, tone = 'accent' }: ProgressBarProps) {
  const percent = max > 0 ? Math.round(Math.min(Math.max(value / max, 0), 1) * 100) : 0;
  const text = valueText ?? `${percent}%`;
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-4 cramped:flex-wrap cramped:gap-y-1">
        <span className="font-medium">{label}</span>
        <span className="text-caption whitespace-nowrap text-muted tabular-nums">{text}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={text}
        className="h-2 overflow-hidden rounded-full bg-canvas ring-1 ring-control ring-inset"
      >
        <div style={{ width: `${percent}%` }} className={cx('grow-x gleam-by h-full rounded-full transition-[width] duration-500', fills[tone])} />
      </div>
    </div>
  );
}

const alertIcons = { info: Info, success: CircleCheck, warning: TriangleAlert, danger: CircleAlert } as const;

/** A message that stays on the page. For a short confirmation that disappears, use a toast. */
export function Alert({ tone, title, children, action }: { tone: keyof typeof alertIcons; title: string; children?: ReactNode; action?: ReactNode }) {
  const Icon = alertIcons[tone];
  return (
    <div className={cx('flex flex-wrap items-start gap-3 rounded-md p-4', tones[tone])}>
      <Icon aria-hidden size={20} className="shrink-0" />
      <div className="grid min-w-0 flex-1 gap-1">
        <p className="font-semibold">{title}</p>
        {children && <div className="text-ink">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cx('block animate-pulse rounded-md bg-raised', className)} />;
}

export function EmptyState({ icon: Icon, title, children, action, art = 'lost' }: { icon: LucideIcon; art?: SceneName; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="sky grid items-center gap-x-8 rounded-lg border border-dashed border-control md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <Scene name={art} className="h-44 w-full md:order-2 md:h-auto" />
      <div className="relative z-1 flex flex-col items-start gap-4 p-6 md:p-8">
        <Icon aria-hidden size={24} className="text-accent-text" />
        <div className="grid max-w-[60ch] gap-2">
          <h2 className="text-heading">{title}</h2>
          <div className="text-muted">{children}</div>
        </div>
        {action}
      </div>
    </div>
  );
}
