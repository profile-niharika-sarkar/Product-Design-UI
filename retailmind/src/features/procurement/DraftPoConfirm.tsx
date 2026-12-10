import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/overlay.tsx';
import { useCreatePurchaseOrder } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import type { PurchaseOrder } from '@/domain/types.ts';

export interface DraftPlan {
  supplierId: string;
  supplierName: string;
  lines: { productId: string; productName: string; quantity: number; unitCost: number }[];
}

/**
 * Confirms, then creates draft purchase orders one supplier at a time.
 * Reports only what the backend actually created.
 */
export function DraftPoConfirm({
  plans,
  open,
  onOpenChange,
  onCreated,
}: {
  plans: DraftPlan[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated?: (pos: PurchaseOrder[]) => void;
}) {
  const create = useCreatePurchaseOrder();
  const [busy, setBusy] = useState(false);
  const total = plans.reduce((s, p) => s + p.lines.reduce((x, l) => x + l.quantity * l.unitCost, 0), 0);

  const confirm = async () => {
    setBusy(true);
    const created: PurchaseOrder[] = [];
    try {
      for (const p of plans) {
        created.push(
          await create.mutateAsync({ supplierId: p.supplierId, notes: 'Created from a reorder recommendation', lines: p.lines.map(({ productId, quantity, unitCost }) => ({ productId, quantity, unitCost })) }),
        );
      }
    } catch {
      // The mutation already showed the error. Report whatever did get created.
    } finally {
      setBusy(false);
      onOpenChange(false);
      if (created.length) onCreated?.(created);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Create ${plans.length} draft purchase order${plans.length === 1 ? '' : 's'}?`}
      description="Drafts aren’t sent to suppliers. You can review, edit and submit them in Procurement."
      confirmLabel={`Create draft${plans.length === 1 ? '' : 's'}`}
      onConfirm={confirm}
      loading={busy}
    >
      <ul className="scrollbar-thin flex max-h-72 flex-col gap-3 overflow-y-auto">
        {plans.map((p) => (
          <li key={p.supplierId} className="rounded-[var(--radius-md)] border border-line p-3">
            <p className="text-sm font-semibold">{p.supplierName}</p>
            <ul className="mt-1.5 flex flex-col gap-1 text-[13px]">
              {p.lines.map((l) => (
                <li key={l.productId} className="flex justify-between gap-3">
                  <span className="truncate text-ink/80">{l.productName}</span>
                  <span className="num shrink-0">{fmt.int(l.quantity)} × {fmt.currencyExact(l.unitCost)}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between text-sm font-medium">
        <span>Estimated total</span>
        <span className="num">{fmt.currency(total)}</span>
      </p>
    </ConfirmDialog>
  );
}
