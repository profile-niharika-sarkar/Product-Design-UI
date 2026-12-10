import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button.tsx';
import { Input } from '@/components/ui/form.tsx';
import { Modal } from '@/components/ui/overlay.tsx';
import { useTransitionPurchaseOrder } from '@/data/queries.ts';
import { useToast } from '@/components/ui/toast.tsx';
import type { Product, PurchaseOrder } from '@/domain/types.ts';

export function ReceiveForm({ po, products, open, onOpenChange }: { po: PurchaseOrder; products: Map<string, Product>; open: boolean; onOpenChange: (o: boolean) => void }) {
  const transition = useTransitionPurchaseOrder();
  const toast = useToast();
  const [qty, setQty] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setQty(Object.fromEntries(po.lines.map((l) => [l.productId, String(l.quantity - l.receivedQuantity)])));
      setError(null);
    }
  }, [open, po]);

  const submit = async () => {
    const received: Record<string, number> = {};
    for (const l of po.lines) {
      const raw = qty[l.productId]?.trim() ?? '0';
      const n = Number(raw || 0);
      const remaining = l.quantity - l.receivedQuantity;
      if (!Number.isInteger(n) || n < 0) return setError('Received quantities must be whole numbers of zero or more.');
      if (n > remaining) return setError(`${products.get(l.productId)?.name ?? 'A line'} has only ${remaining} left to receive.`);
      if (n > 0) received[l.productId] = n;
    }
    if (!Object.keys(received).length) return setError('Enter a received quantity for at least one line.');
    setError(null);
    let updated;
    try {
      updated = await transition.mutateAsync({ poId: po.id, to: 'received', received });
    } catch {
      return;
    }
    toast.success(
      updated.status === 'received' ? `${po.poNumber} fully received` : `Partial receipt recorded on ${po.poNumber}`,
      `${Object.values(received).reduce((s, n) => s + n, 0)} units added to stock.`,
    );
    onOpenChange(false);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`Receive ${po.poNumber}`}
      description="Enter what arrived. Stock updates when you confirm; anything outstanding keeps the order partially received."
      className="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={transition.isPending}>Cancel</Button>
          <Button onClick={submit} loading={transition.isPending}>Confirm receipt</Button>
        </>
      }
    >
      <table className="w-full text-[13px]">
        <thead className="text-xs text-muted">
          <tr><th className="pb-2 text-left font-medium">Product</th><th className="pb-2 text-right font-medium">Outstanding</th><th className="w-28 pb-2 text-right font-medium">Received now</th></tr>
        </thead>
        <tbody>
          {po.lines.map((l) => {
            const remaining = l.quantity - l.receivedQuantity;
            const name = products.get(l.productId)?.name ?? l.productId;
            return (
              <tr key={l.productId} className="border-t border-line">
                <td className="py-2 pr-2">{name}</td>
                <td className="num py-2 text-right">{remaining}</td>
                <td className="py-2 pl-3">
                  <Input
                    type="number"
                    min={0}
                    max={remaining}
                    step={1}
                    inputMode="numeric"
                    aria-label={`Received now for ${name}`}
                    disabled={remaining === 0}
                    value={qty[l.productId] ?? ''}
                    onChange={(e) => setQty((q) => ({ ...q, [l.productId]: e.target.value }))}
                    className="num text-right"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {error && <p role="alert" className="mt-3 text-xs font-medium text-error">{error}</p>}
    </Modal>
  );
}
