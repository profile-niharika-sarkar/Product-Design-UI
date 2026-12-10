import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button.tsx';
import { Field, Input, Select } from '@/components/ui/form.tsx';
import { Modal } from '@/components/ui/overlay.tsx';
import { useCategories, useCreateProduct, useSuppliers, useUpdateProduct } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import type { Product } from '@/domain/types.ts';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Enter a product name.').max(120),
    sku: z.string().trim().min(3, 'Enter a SKU of at least 3 characters.').max(32).regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers and hyphens only.'),
    categoryId: z.string().min(1, 'Choose a category.'),
    supplierId: z.string().min(1, 'Choose a supplier.'),
    unitCost: z.number({ error: 'Enter the unit cost.' }).nonnegative('Cost can’t be negative.'),
    unitPrice: z.number({ error: 'Enter the selling price.' }).positive('Price must be above zero.'),
    stockOnHand: z.number({ error: 'Enter opening stock, or 0.' }).int('Use a whole number.').nonnegative('Stock can’t be negative.'),
  });

type Values = z.infer<typeof schema>;

export function ProductForm({ open, onOpenChange, product }: { open: boolean; onOpenChange: (o: boolean) => void; product?: Product }) {
  const categories = useCategories();
  const suppliers = useSuppliers();
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const errors = form.formState.errors;

  useEffect(() => {
    if (!open) return;
    form.reset(
      product
        ? { name: product.name, sku: product.sku, categoryId: product.categoryId, supplierId: product.supplierId, unitCost: product.unitCost, unitPrice: product.unitPrice, stockOnHand: product.stockOnHand }
        : { name: '', sku: '', categoryId: '', supplierId: '', unitCost: undefined as unknown as number, unitPrice: undefined as unknown as number, stockOnHand: 0 },
    );
  }, [open, product, form]);

  const cost = form.watch('unitCost');
  const price = form.watch('unitPrice');
  const marginText = Number.isFinite(cost) && Number.isFinite(price) && price > 0 ? `Gross margin ${fmt.pct((price - cost) / price)}` : undefined;

  const submit = form.handleSubmit(async (v) => {
    try {
      if (product) await update.mutateAsync({ id: product.id, input: { name: v.name, sku: v.sku, categoryId: v.categoryId, supplierId: v.supplierId, unitCost: v.unitCost, unitPrice: v.unitPrice } });
      else await create.mutateAsync(v);
    } catch {
      return;
    }
    onOpenChange(false);
  });

  const pending = create.isPending || update.isPending;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={product ? 'Edit product' : 'Add product'}
      description={product ? 'Changes apply to future orders and analysis. Stock is changed with an adjustment.' : 'New products appear in inventory and forecasting once they start selling.'}
      className="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={pending}>Cancel</Button>
          <Button onClick={submit} loading={pending}>{product ? 'Save changes' : 'Add product'}</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
        <Field label="Product name" error={errors.name?.message} required className="sm:col-span-2">
          {(ids) => <Input autoFocus {...ids} {...form.register('name')} />}
        </Field>
        <Field label="SKU" error={errors.sku?.message} required>
          {(ids) => <Input className="num uppercase" {...ids} {...form.register('sku')} />}
        </Field>
        <Field label="Category" error={errors.categoryId?.message} required>
          {(ids) => (
            <Select {...ids} {...form.register('categoryId')}>
              <option value="">Choose…</option>
              {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Supplier" error={errors.supplierId?.message} required className="sm:col-span-2">
          {(ids) => (
            <Select {...ids} {...form.register('supplierId')}>
              <option value="">Choose…</option>
              {suppliers.data?.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.leadTimeDays}-day lead time</option>)}
            </Select>
          )}
        </Field>
        <Field label="Unit cost (₹)" error={errors.unitCost?.message} required>
          {(ids) => <Input type="number" step="0.01" min={0} inputMode="decimal" {...ids} {...form.register('unitCost', { valueAsNumber: true })} />}
        </Field>
        <Field label="Selling price (₹)" error={errors.unitPrice?.message} hint={marginText} required>
          {(ids) => <Input type="number" step="0.01" min={0} inputMode="decimal" {...ids} {...form.register('unitPrice', { valueAsNumber: true })} />}
        </Field>
        {!product && (
          <Field label="Opening stock" error={errors.stockOnHand?.message} hint="Recorded as a stock count movement.">
            {(ids) => <Input type="number" min={0} step={1} inputMode="numeric" {...ids} {...form.register('stockOnHand', { valueAsNumber: true })} />}
          </Field>
        )}
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
