import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Layers, XCircle } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/badge.tsx';
import { STOCK_STATUS_LABELS, type StockStatus } from '@/domain/inventory.ts';
import { t } from '@/motion/tokens.ts';

const TONE: Record<StockStatus, BadgeTone> = { healthy: 'success', low: 'warning', out: 'error', overstock: 'info' };
const ICON = { healthy: CheckCircle2, low: AlertTriangle, out: XCircle, overstock: Layers };

export function StockStatusIcon({ status, className }: { status: StockStatus; className?: string }) {
  const Icon = ICON[status];
  return <Icon className={className} aria-hidden />;
}

/** Status badge that cross-fades when the status changes after a stock update. */
export function StockBadge({ status }: { status: StockStatus }) {
  return (
    <span className="inline-grid">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={status} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={t.card} className="[grid-area:1/1]">
          <Badge tone={TONE[status]}>
            <StockStatusIcon status={status} />
            {STOCK_STATUS_LABELS[status]}
          </Badge>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
