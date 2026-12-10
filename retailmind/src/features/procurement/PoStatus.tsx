import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/badge.tsx';
import { STATUS_LABELS, stepIndex, WORKFLOW_STEPS } from '@/domain/procurement.ts';
import type { PurchaseOrderStatus } from '@/domain/types.ts';
import { cn } from '@/lib/cn.ts';
import { duration, ease } from '@/motion/tokens.ts';

const TONE: Record<PurchaseOrderStatus, BadgeTone> = {
  draft: 'neutral',
  submitted: 'info',
  confirmed: 'brand',
  partially_received: 'warning',
  received: 'success',
  closed: 'dark',
  cancelled: 'error',
};

export function PoStatusBadge({ status }: { status: PurchaseOrderStatus }) {
  return (
    <motion.span key={status} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: duration.card, ease: ease.out }} className="inline-flex">
      <Badge tone={TONE[status]}>{STATUS_LABELS[status]}</Badge>
    </motion.span>
  );
}

/** Compact progress bar for list rows. */
export function PoProgressBar({ status }: { status: PurchaseOrderStatus }) {
  const i = stepIndex(status);
  const pct = status === 'cancelled' ? 0 : ((i + 1) / WORKFLOW_STEPS.length) * 100;
  return (
    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-line" role="img" aria-label={`Step ${i + 1} of ${WORKFLOW_STEPS.length}`}>
      <motion.div
        className={cn('h-full origin-left rounded-full', status === 'cancelled' ? 'bg-error' : 'bg-brand')}
        initial={false}
        animate={{ scaleX: pct / 100 }}
        transition={{ duration: duration.data, ease: ease.inOut }}
        style={{ width: '100%' }}
      />
    </div>
  );
}

/**
 * Workflow stepper. It is driven only by the persisted status, so it moves
 * after the backend confirms a transition, never optimistically.
 */
export function PoWorkflow({ status }: { status: PurchaseOrderStatus }) {
  if (status === 'cancelled') {
    return (
      <p className="flex items-center gap-2 rounded-[var(--radius-md)] bg-error-soft px-3 py-2 text-[13px] text-error-ink">
        <X className="size-4" aria-hidden /> This order was cancelled.
      </p>
    );
  }
  const current = stepIndex(status);
  const pct = (current / (WORKFLOW_STEPS.length - 1)) * 100;
  return (
    <div>
      <ol className="relative grid grid-cols-6" aria-label="Purchase order progress">
        <div className="absolute left-[8.33%] right-[8.33%] top-3 h-0.5 bg-line" aria-hidden>
          <motion.div
            className="h-full origin-left bg-brand"
            initial={false}
            animate={{ scaleX: pct / 100 }}
            transition={{ duration: duration.data, ease: ease.inOut }}
          />
        </div>
        {WORKFLOW_STEPS.map((s, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={s} className="relative flex flex-col items-center gap-1.5 text-center" aria-current={active ? 'step' : undefined}>
              <motion.span
                className={cn(
                  'z-10 grid size-6 place-items-center rounded-full border-2 text-[10px] font-semibold',
                  done ? 'border-brand bg-brand text-white' : active ? 'border-brand bg-surface text-brand' : 'border-line bg-surface text-muted',
                )}
                initial={false}
                animate={{ scale: active ? 1.08 : 1 }}
                transition={{ duration: duration.card, ease: ease.out, delay: active ? duration.data * 0.8 : 0 }}
              >
                {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </motion.span>
              <span className={cn('text-[11px] leading-tight', active ? 'font-semibold text-ink' : 'text-muted')}>
                {STATUS_LABELS[s]}
                <span className="sr-only">{done ? ' (done)' : active ? ' (current)' : ''}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
