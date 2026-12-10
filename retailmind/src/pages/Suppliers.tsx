import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Mail, Pencil, Phone, Plus, Truck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card } from '@/components/ui/card.tsx';
import { Field, Input } from '@/components/ui/form.tsx';
import { Modal } from '@/components/ui/overlay.tsx';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states.tsx';
import { useInventoryAnalysis, useSaveSupplier } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import { daysLate, deliveryState, isOpen, poTotal } from '@/domain/procurement.ts';
import type { Supplier } from '@/domain/types.ts';
import { PoStatusBadge } from '@/features/procurement/PoStatus.tsx';
import { cn } from '@/lib/cn.ts';
import { Stagger, StaggerItem } from '@/motion/primitives.tsx';
import { duration, ease } from '@/motion/tokens.ts';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the supplier name.').max(100),
  contactName: z.string().trim().min(2, 'Enter a contact name.').max(80),
  email: z.email('Enter a valid email address.'),
  phone: z.string().trim().min(5, 'Enter a phone number.').max(30),
  leadTimeDays: z.number({ error: 'Enter the lead time in days.' }).int('Use whole days.').min(1, 'At least 1 day.').max(180, 'At most 180 days.'),
  terms: z.string().trim().min(2, 'Enter payment terms, e.g. Net 30.').max(30),
  country: z.string().trim().min(2, 'Enter a country.').max(60),
});
type Values = z.infer<typeof schema>;

function SupplierForm({ open, onOpenChange, supplier }: { open: boolean; onOpenChange: (o: boolean) => void; supplier?: Supplier }) {
  const save = useSaveSupplier();
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const e = form.formState.errors;
  useEffect(() => {
    if (open) form.reset(supplier ?? { name: '', contactName: '', email: '', phone: '', leadTimeDays: 7, terms: 'Net 30', country: '' });
  }, [open, supplier, form]);
  const submit = form.handleSubmit(async (v) => {
    try {
      await save.mutateAsync({ id: supplier?.id, input: v });
      onOpenChange(false);
    } catch {
      /* error toast shown by the mutation */
    }
  });
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={supplier ? 'Edit supplier' : 'Add supplier'}
      description="Lead time drives reorder points and expected delivery dates."
      className="max-w-xl"
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={save.isPending}>{supplier ? 'Save changes' : 'Add supplier'}</Button></>}
    >
      <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" error={e.name?.message} required className="sm:col-span-2">{(ids) => <Input {...ids} {...form.register('name')} />}</Field>
        <Field label="Contact" error={e.contactName?.message} required>{(ids) => <Input {...ids} {...form.register('contactName')} />}</Field>
        <Field label="Email" error={e.email?.message} required>{(ids) => <Input type="email" {...ids} {...form.register('email')} />}</Field>
        <Field label="Phone" error={e.phone?.message} required>{(ids) => <Input type="tel" {...ids} {...form.register('phone')} />}</Field>
        <Field label="Lead time (days)" error={e.leadTimeDays?.message} required>{(ids) => <Input type="number" min={1} max={180} {...ids} {...form.register('leadTimeDays', { valueAsNumber: true })} />}</Field>
        <Field label="Payment terms" error={e.terms?.message} required>{(ids) => <Input {...ids} {...form.register('terms')} />}</Field>
        <Field label="Country" error={e.country?.message} required>{(ids) => <Input {...ids} {...form.register('country')} />}</Field>
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}

export default function Suppliers() {
  const { can } = useAuth();
  const [params] = useSearchParams();
  const inv = useInventoryAnalysis();
  const [expanded, setExpanded] = useState<string | null>(params.get('supplier'));
  const [editing, setEditing] = useState<Supplier | 'new' | null>(null);

  const rows = useMemo(() => {
    if (!inv.suppliers || !inv.purchaseOrders || !inv.products) return [];
    const now = new Date();
    return inv.suppliers.map((s) => {
      const pos = inv.purchaseOrders!.filter((p) => p.supplierId === s.id);
      const delivered = pos.filter((p) => p.receivedAt && p.expectedAt);
      const late = delivered.filter((p) => deliveryState(p, now) === 'late');
      const overdue = pos.filter((p) => deliveryState(p, now) === 'overdue');
      return {
        s,
        pos,
        products: inv.products!.filter((p) => p.supplierId === s.id),
        onTime: delivered.length ? (delivered.length - late.length) / delivered.length : null,
        avgLate: late.length ? late.reduce((x, p) => x + daysLate(p, now), 0) / late.length : 0,
        open: pos.filter(isOpen),
        overdue,
        spend90: pos.filter((p) => p.submittedAt && now.getTime() - new Date(p.submittedAt).getTime() < 90 * 86_400_000).reduce((x, p) => x + poTotal(p), 0),
      };
    }).sort((a, b) => b.overdue.length - a.overdue.length || (a.onTime ?? 1) - (b.onTime ?? 1));
  }, [inv.suppliers, inv.purchaseOrders, inv.products]);

  return (
    <>
      <PageHeader
        title="Suppliers"
        description="Delivery performance, open orders and catalogue for each supplier. Late and overdue suppliers are listed first."
        actions={can('supplier:write') && <Button onClick={() => setEditing('new')}><Plus /> Add supplier</Button>}
      />
      {inv.error ? <Card><ErrorState error={inv.error} onRetry={inv.refetch} /></Card> : inv.isLoading ? (
        <div className="flex flex-col gap-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : !rows.length ? (
        <Card><EmptyState icon={Truck} title="No suppliers yet" description="Add a supplier to start raising purchase orders." /></Card>
      ) : (
        <Stagger step={0.04} className="flex flex-col gap-3">
          {rows.map((r) => {
            const open = expanded === r.s.id;
            return (
              <StaggerItem key={r.s.id}>
                <Card className={cn('overflow-hidden transition-[border-color,box-shadow] duration-200', open && 'border-line-strong shadow-[var(--shadow-raised)]')}>
                  <button
                    className="grid w-full grid-cols-2 items-center gap-x-4 gap-y-3 p-5 text-left sm:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto]"
                    aria-expanded={open}
                    aria-controls={`sup-${r.s.id}`}
                    onClick={() => setExpanded(open ? null : r.s.id)}
                  >
                    <div className="col-span-2 min-w-0 sm:col-span-1">
                      <p className="truncate font-semibold">{r.s.name}</p>
                      <p className="text-xs text-muted">{r.s.country} · {r.products.length} products</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted">On-time delivery</p>
                      <p className={cn('num text-sm font-semibold', r.onTime !== null && r.onTime < 0.75 ? 'text-error' : r.onTime !== null && r.onTime < 0.9 ? 'text-warning' : 'text-ink')}>{r.onTime === null ? '—' : fmt.pct(r.onTime, 0)}</p>
                    </div>
                    <div><p className="text-xs text-muted">Lead time</p><p className="num text-sm font-semibold">{r.s.leadTimeDays} days</p></div>
                    <div><p className="text-xs text-muted">Open orders</p><p className="num text-sm font-semibold">{r.open.length}</p></div>
                    <div>
                      <p className="text-xs text-muted">Status</p>
                      {r.overdue.length ? <Badge tone="error">{r.overdue.length} overdue</Badge> : r.avgLate > 0 ? <Badge tone="warning">Late avg {fmt.dec1(r.avgLate)}d</Badge> : <Badge tone="success">Reliable</Badge>}
                    </div>
                    <ChevronDown className={cn('hidden size-5 text-muted transition-transform duration-200 sm:block', open && 'rotate-180')} aria-hidden />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div id={`sup-${r.s.id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: duration.modal, ease: ease.inOut }} className="overflow-hidden">
                        <div className="grid gap-6 border-t border-line p-5 lg:grid-cols-3">
                          <div className="text-[13px]">
                            <h3 className="mb-2 text-sm font-semibold">Contact</h3>
                            <p className="font-medium">{r.s.contactName}</p>
                            <p className="mt-1 flex items-center gap-1.5 text-muted"><Mail className="size-3.5" aria-hidden /><a href={`mailto:${r.s.email}`} className="text-brand hover:underline">{r.s.email}</a></p>
                            <p className="mt-1 flex items-center gap-1.5 text-muted"><Phone className="size-3.5" aria-hidden />{r.s.phone}</p>
                            <p className="mt-2 text-muted">Terms {r.s.terms} · Spend last 90 days <span className="num text-ink">{fmt.currency(r.spend90)}</span></p>
                            {can('supplier:write') && <Button variant="secondary" size="sm" className="mt-3" onClick={() => setEditing(r.s)}><Pencil /> Edit supplier</Button>}
                          </div>
                          <div>
                            <h3 className="mb-2 text-sm font-semibold">Recent purchase orders</h3>
                            <ul className="flex flex-col gap-1.5 text-[13px]">
                              {r.pos.slice(0, 5).map((p) => (
                                <li key={p.id} className="flex items-center gap-2">
                                  <Link to={`/app/procurement?po=${p.id}`} className="num font-medium hover:text-brand hover:underline">{p.poNumber}</Link>
                                  <PoStatusBadge status={p.status} />
                                  <span className="num ml-auto text-muted">{fmt.currency(poTotal(p))}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3 className="mb-2 text-sm font-semibold">Products supplied</h3>
                            <ul className="flex flex-col gap-1 text-[13px]">
                              {r.products.slice(0, 8).map((p) => (
                                <li key={p.id} className="flex justify-between gap-2">
                                  <Link to={`/app/inventory?product=${p.id}`} className="truncate hover:text-brand hover:underline">{p.name}</Link>
                                  <span className="num text-muted">{p.stockOnHand} on hand</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
      <SupplierForm open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} supplier={editing && editing !== 'new' ? editing : undefined} />
    </>
  );
}
