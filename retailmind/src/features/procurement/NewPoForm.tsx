import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button.tsx';
import { Field, Input, Select, Textarea } from '@/components/ui/form.tsx';
import { Modal } from '@/components/ui/overlay.tsx';
import { useCreatePurchaseOrder } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import type { ProductAnalysis } from '@/domain/inventory.ts';
import type { Product, PurchaseOrder, Supplier } from '@/domain/types.ts';

interface Line { productId: string; quantity: string }

export function NewPoForm({
  open,
  onOpenChange,
  suppliers,
  products,
  analysis,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  suppliers: Supplier[];
  products: Product[];
  analysis?: Map<string, ProductAnalysis>;
  onCreated: (po: PurchaseOrder) => void;
}) {
  const create = useCreatePurchaseOrder();
  const [supplierId, setSupplierId] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSupplierId('');
      setLines([]);
      setNotes('');
      setError(null);
    }
  }, [open]);

  const supplierProducts = useMemo(() => products.filter((p) => p.supplierId === supplierId && p.status === 'active'), [products, supplierId]);

  const chooseSupplier = (id: string) => {
    setSupplierId(id);
    // Pre-fill with this supplier's recommended reorders; people edit from there.
    const rec = products.filter((p) => p.supplierId === id && analysis?.get(p.id)?.needsReorder);
    setLines(rec.length ? rec.map((p) => ({ productId: p.id, quantity: String(analysis!.get(p.id)!.recommendedQty) })) : [{ productId: '', quantity: '' }]);
  };

  const total = lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (products.find((p) => p.id === l.productId)?.unitCost ?? 0), 0);

  const submit = async () => {
    if (!supplierId) return setError('Choose a supplier.');
    const valid = lines.filter((l) => l.productId);
    if (!valid.length) return setError('Add at least one product.');
    if (new Set(valid.map((l) => l.productId)).size !== valid.length) return setError('Each product can appear only once. Combine the quantities.');
    for (const l of valid) {
      const n = Number(l.quantity);
      if (!Number.isInteger(n) || n <= 0) return setError('Quantities must be whole numbers above zero.');
    }
    setError(null);
    let po;
    try {
      po = await create.mutateAsync({
      supplierId,
      notes,
      lines: valid.map((l) => ({ productId: l.productId, quantity: Number(l.quantity), unitCost: products.find((p) => p.id === l.productId)!.unitCost })),
    });
    } catch {
      return;
    }
    onOpenChange(false);
    onCreated(po);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="New purchase order"
      description="Saved as a draft. Nothing is sent to the supplier until you submit it."
      className="max-w-2xl"
      footer={
        <>
          <span className="mr-auto self-center text-sm text-muted">Total <span className="num font-medium text-ink">{fmt.currencyExact(total)}</span></span>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={create.isPending}>Cancel</Button>
          <Button onClick={submit} loading={create.isPending}>Create draft</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Supplier" required>
          {(ids) => (
            <Select {...ids} value={supplierId} onChange={(e) => chooseSupplier(e.target.value)}>
              <option value="">Choose a supplier…</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          )}
        </Field>
        {supplierId && (
          <div>
            <p className="mb-2 text-[13px] font-medium">Lines</p>
            <ul className="flex flex-col gap-2">
              {lines.map((l, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Select aria-label={`Product for line ${i + 1}`} value={l.productId} onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, productId: e.target.value } : x)))} className="flex-1">
                    <option value="">Choose a product…</option>
                    {supplierProducts.map((p) => <option key={p.id} value={p.id}>{p.name} ({fmt.currencyExact(p.unitCost)})</option>)}
                  </Select>
                  <Input aria-label={`Quantity for line ${i + 1}`} type="number" min={1} step={1} inputMode="numeric" value={l.quantity} onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))} className="num w-24 text-right" />
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove line ${i + 1}`} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}><Trash2 /></Button>
                </li>
              ))}
            </ul>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setLines((ls) => [...ls, { productId: '', quantity: '' }])}><Plus /> Add line</Button>
          </div>
        )}
        <Field label="Notes for the team" hint="Optional. Not sent to the supplier.">
          {(ids) => <Textarea {...ids} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} />}
        </Field>
        {error && <p role="alert" className="text-xs font-medium text-error">{error}</p>}
      </div>
    </Modal>
  );
}
