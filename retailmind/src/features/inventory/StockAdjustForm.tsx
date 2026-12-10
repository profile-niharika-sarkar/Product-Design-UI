import { zodResolver } from '@hookform/resolvers/zod';
import { Minus, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button.tsx';
import { Field, Input, Select } from '@/components/ui/form.tsx';
import { useAdjustStock } from '@/data/queries.ts';
import type { Product } from '@/domain/types.ts';
import { cn } from '@/lib/cn.ts';

const REASONS = [
  { value: 'count', label: 'Stock count correction' },
  { value: 'damage', label: 'Damaged or expired' },
  { value: 'return', label: 'Customer return' },
  { value: 'adjustment', label: 'Other adjustment' },
] as const;

function schema(onHand: number) {
  return z
    .object({
      direction: z.enum(['add', 'remove']),
      quantity: z.number({ error: 'Enter a quantity.' }).int('Use a whole number.').positive('Enter a quantity above zero.').max(100000, 'That’s more than one adjustment should be.'),
      reason: z.enum(['count', 'damage', 'return', 'adjustment']),
      note: z.string().max(200, 'Keep the note under 200 characters.'),
    })
    .refine((v) => v.direction === 'add' || v.quantity <= onHand, {
      path: ['quantity'],
      message: `Only ${onHand} on hand. You can remove at most ${onHand}.`,
    });
}

type Values = z.infer<ReturnType<typeof schema>>;

export function StockAdjustForm({ product, onDone }: { product: Product; onDone?: () => void }) {
  const adjust = useAdjustStock();
  const form = useForm<Values>({
    resolver: zodResolver(schema(product.stockOnHand)),
    defaultValues: { direction: 'add', quantity: undefined as unknown as number, reason: 'count', note: '' },
  });
  const direction = form.watch('direction');
  const qty = form.watch('quantity');
  const preview = Number.isFinite(qty) && qty > 0 ? product.stockOnHand + (direction === 'add' ? qty : -qty) : null;
  const errors = form.formState.errors;

  const submit = form.handleSubmit(async (v) => {
    try {
      await adjust.mutateAsync({ productId: product.id, delta: v.direction === 'add' ? v.quantity : -v.quantity, reason: v.reason, note: v.note });
    } catch {
      return; // the mutation's error toast explains it; keep the form as entered
    }
    form.reset({ direction: v.direction, quantity: undefined as unknown as number, reason: v.reason, note: '' });
    onDone?.();
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Adjustment direction" className="grid grid-cols-2 gap-2">
        {(['add', 'remove'] as const).map((d) => (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={direction === d}
            onClick={() => form.setValue('direction', d, { shouldValidate: form.formState.isSubmitted })}
            className={cn(
              'flex h-9 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border text-sm font-medium transition-colors duration-150',
              direction === d ? 'border-brand bg-soft text-brand' : 'border-line text-muted hover:border-line-strong hover:text-ink',
            )}
          >
            {d === 'add' ? <Plus className="size-4" /> : <Minus className="size-4" />}
            {d === 'add' ? 'Add stock' : 'Remove stock'}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Quantity" error={errors.quantity?.message} required>
          {(ids) => <Input type="number" inputMode="numeric" min={1} step={1} {...ids} {...form.register('quantity', { valueAsNumber: true })} />}
        </Field>
        <Field label="Reason" error={errors.reason?.message}>
          {(ids) => (
            <Select {...ids} {...form.register('reason')}>
              {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Note" hint="Optional. Visible in the movement history." error={errors.note?.message}>
        {(ids) => <Input placeholder="e.g. Shelf count on Tuesday" {...ids} {...form.register('note')} />}
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted" aria-live="polite">
          {preview !== null && preview >= 0 ? (
            <>On hand will be <span className="num font-medium text-ink">{product.stockOnHand}</span> → <span className="num font-semibold text-ink">{preview}</span></>
          ) : (
            'Changes are saved and logged with your name.'
          )}
        </p>
        <Button type="submit" loading={adjust.isPending} success={adjust.isSuccess && !form.formState.isDirty}>
          {direction === 'add' ? 'Add stock' : 'Remove stock'}
        </Button>
      </div>
    </form>
  );
}
