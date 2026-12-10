import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, ChevronDown, Minus, type LucideIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Sparkline } from '@/components/charts/Sparkline.tsx';
import { Card } from '@/components/ui/card.tsx';
import { fmt } from '@/domain/format.ts';
import { cn } from '@/lib/cn.ts';
import { AnimatedNumber } from '@/motion/primitives.tsx';
import { duration, ease } from '@/motion/tokens.ts';
import { color, viz } from '@/theme/colors.ts';

export interface KpiDetail {
  label: string;
  value: string;
}

/**
 * KPI card. The value is derived from records by the caller; the counter only
 * animates the displayed text from the previous value. `goodWhenUp` decides
 * whether an increase is shown as positive (revenue) or negative (stockout risk).
 */
export function KpiCard({
  label,
  value,
  format,
  change,
  changeLabel = 'vs previous period',
  goodWhenUp = true,
  spark,
  icon: Icon,
  details,
  footnote,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  change?: number | null;
  changeLabel?: string;
  goodWhenUp?: boolean;
  spark?: number[];
  icon: LucideIcon;
  details: KpiDetail[];
  footnote?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const hasChange = change !== undefined && change !== null && Number.isFinite(change);
  const flat = hasChange && Math.abs(change!) < 0.005;
  const up = hasChange && change! > 0;
  const good = flat ? null : up === goodWhenUp;
  const Arrow = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;

  return (
    <Card interactive className="flex flex-col overflow-hidden">
      <button
        className="flex flex-1 flex-col p-5 text-left"
        aria-expanded={open}
        aria-controls={`${id}-details`}
        onClick={() => setOpen((o) => !o)}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[13px] font-medium text-muted">
            <span className="grid size-7 place-items-center rounded-lg bg-soft text-brand">
              <Icon className="size-4" aria-hidden />
            </span>
            {label}
          </span>
          <ChevronDown className={cn('size-4 text-muted transition-transform duration-200', open && 'rotate-180')} aria-hidden />
        </div>
        <AnimatedNumber value={value} format={format} className="num mt-3 block text-[26px] font-medium leading-none text-ink" />
        <div className="mt-2.5 flex min-h-5 items-center gap-2 text-xs">
          {hasChange ? (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium',
                good === null ? 'bg-canvas text-muted' : good ? 'bg-success-soft text-success-ink' : 'bg-error-soft text-error-ink',
              )}
            >
              <Arrow className="size-3.5" aria-hidden />
              <span className="num">{fmt.signedPct(change!)}</span>
              <span className="sr-only">{good === null ? 'unchanged' : good ? 'favourable' : 'unfavourable'}</span>
            </span>
          ) : null}
          <span className="text-muted">{hasChange ? changeLabel : footnote}</span>
        </div>
        {spark && spark.length > 1 && (
          <div className="mt-3 -mb-1">
            <Sparkline values={spark} id={id.replace(/:/g, '')} color={good === false ? color.error : viz.series} />
          </div>
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-details`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: duration.card + 0.06, ease: ease.inOut }}
            className="overflow-hidden"
          >
            <dl className="mx-5 mb-4 grid gap-1.5 border-t border-line pt-3 text-[13px]">
              {details.map((d) => (
                <div key={d.label} className="flex justify-between gap-3">
                  <dt className="text-muted">{d.label}</dt>
                  <dd className="num text-ink">{d.value}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
