import { motion } from 'framer-motion';
import { ClipboardList, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card } from '@/components/ui/card.tsx';
import { ConfirmDialog, Drawer } from '@/components/ui/overlay.tsx';
import { Segmented } from '@/components/ui/segmented.tsx';
import { EmptyState, ErrorState, PermissionNote, Skeleton } from '@/components/ui/states.tsx';
import { useToast } from '@/components/ui/toast.tsx';
import { useInventoryAnalysis, usePoEvents, useTransitionPurchaseOrder } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import { daysLate, deliveryState, isOpen, poTotal, STATUS_LABELS } from '@/domain/procurement.ts';
import type { PurchaseOrder, PurchaseOrderStatus } from '@/domain/types.ts';
import { NewPoForm } from '@/features/procurement/NewPoForm.tsx';
import { PoProgressBar, PoStatusBadge, PoWorkflow } from '@/features/procurement/PoStatus.tsx';
import { ReceiveForm } from '@/features/procurement/ReceiveForm.tsx';
import { t } from '@/motion/tokens.ts';

type Filter = 'open' | 'draft' | 'overdue' | 'all';

const NEXT: Partial<Record<PurchaseOrderStatus, { to: PurchaseOrderStatus; label: string; confirm: string }>> = {
  draft: { to: 'submitted', label: 'Submit to supplier', confirm: 'The order is marked as sent and an expected delivery date is set from the supplier’s lead time.' },
  submitted: { to: 'confirmed', label: 'Mark as confirmed', confirm: 'Record that the supplier has confirmed this order.' },
  received: { to: 'closed', label: 'Close order', confirm: 'Closing locks the order. Do this once invoices are reconciled.' },
};

function DeliveryBadge({ po }: { po: PurchaseOrder }) {
  const s = deliveryState(po, new Date());
  if (s === 'overdue') return <Badge tone="error">{daysLate(po, new Date())} days overdue</Badge>;
  if (s === 'late') return <Badge tone="warning">Arrived {daysLate(po, new Date())} days late</Badge>;
  if (s === 'on_time') return <Badge tone="success">On time</Badge>;
  return null;
}

export default function Procurement() {
  const { can } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const inv = useInventoryAnalysis();
  const transition = useTransitionPurchaseOrder();
  const [filter, setFilter] = useState<Filter>(params.get('status') === 'draft' ? 'draft' : 'open');
  const [creating, setCreating] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [confirm, setConfirm] = useState<{ to: PurchaseOrderStatus; label: string; confirm: string } | null>(null);

  const openId = params.get('po');
  const po = inv.purchaseOrders?.find((p) => p.id === openId);
  const events = usePoEvents(openId);
  const supplierById = useMemo(() => new Map(inv.suppliers?.map((s) => [s.id, s]) ?? []), [inv.suppliers]);
  const productById = useMemo(() => new Map(inv.products?.map((p) => [p.id, p]) ?? []), [inv.products]);

  const list = useMemo(() => {
    const all = inv.purchaseOrders ?? [];
    const now = new Date();
    if (filter === 'open') return all.filter(isOpen);
    if (filter === 'draft') return all.filter((p) => p.status === 'draft');
    if (filter === 'overdue') return all.filter((p) => deliveryState(p, now) === 'overdue');
    return all;
  }, [inv.purchaseOrders, filter]);

  const openPo = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('po', id);
    else next.delete('po');
    setParams(next);
  };

  const runTransition = async (to: PurchaseOrderStatus, label: string) => {
    if (!po) return;
    try {
      await transition.mutateAsync({ poId: po.id, to });
    } catch {
      return; // error toast already shown; the status stays as the server has it
    }
    toast.success(`${po.poNumber}: ${STATUS_LABELS[to].toLowerCase()}`, label);
    setConfirm(null);
  };

  const supplier = po ? supplierById.get(po.supplierId) : undefined;
  const next = po ? NEXT[po.status] : undefined;
  const canReceive = po && (po.status === 'confirmed' || po.status === 'partially_received');
  const canCancel = po && ['draft', 'submitted', 'confirmed'].includes(po.status);

  return (
    <>
      <PageHeader
        title="Procurement"
        description="Purchase orders from draft to closed. Receiving an order adds its stock automatically."
        actions={can('po:create') && <Button onClick={() => setCreating(true)}><Plus /> New purchase order</Button>}
      />
      <div className="mb-4">
        <Segmented
          label="Filter purchase orders"
          value={filter}
          onChange={setFilter}
          options={[{ value: 'open', label: 'Open' }, { value: 'draft', label: 'Drafts' }, { value: 'overdue', label: 'Overdue' }, { value: 'all', label: 'All' }]}
        />
      </div>

      <Card className="overflow-hidden">
        {inv.error ? (
          <ErrorState error={inv.error} onRetry={inv.refetch} />
        ) : inv.isLoading ? (
          <div className="flex flex-col gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !list.length ? (
          <EmptyState icon={ClipboardList} title="No purchase orders here" description={filter === 'overdue' ? 'Nothing is overdue. Every open order is within its expected date.' : 'Create a purchase order, or turn a reorder recommendation into a draft.'} />
        ) : (
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <caption className="sr-only">Purchase orders</caption>
              <thead className="bg-canvas text-xs text-muted">
                <tr>
                  {['Order', 'Supplier', 'Status', 'Progress', 'Expected', 'Value'].map((h, i) => (
                    <th key={h} scope="col" className={`px-4 py-2.5 font-medium ${i === 5 ? 'text-right' : ''}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((p, i) => (
                  <motion.tr
                    key={p.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ ...t.card, delay: Math.min(i, 10) * 0.02 }}
                    className="cursor-pointer border-t border-line transition-colors duration-150 hover:bg-canvas"
                    onClick={() => openPo(p.id)}
                  >
                    <td className="px-4 py-3">
                      <button className="num whitespace-nowrap font-medium text-ink hover:text-brand" onClick={(e) => { e.stopPropagation(); openPo(p.id); }}>{p.poNumber}</button>
                      <p className="whitespace-nowrap text-xs text-muted">{fmt.date(p.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">{supplierById.get(p.supplierId)?.name}</td>
                    <td className="px-4 py-3"><PoStatusBadge status={p.status} /></td>
                    <td className="px-4 py-3"><PoProgressBar status={p.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="num">{p.expectedAt ? fmt.date(p.expectedAt) : '—'}</span>
                        <DeliveryBadge po={p} />
                      </div>
                    </td>
                    <td className="num px-4 py-3 text-right">{fmt.currency(poTotal(p))}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Drawer
        open={!!openId && !!po}
        onOpenChange={(o) => !o && openPo(null)}
        title={po ? `${po.poNumber} · ${supplier?.name ?? ''}` : ''}
        description={po && <span className="flex flex-wrap items-center gap-2"><PoStatusBadge status={po.status} /><DeliveryBadge po={po} /></span>}
        className="max-w-[620px]"
        footer={
          po && can('po:transition') ? (
            <>
              {canCancel && <Button variant="ghost" onClick={() => setConfirm({ to: 'cancelled', label: 'Cancel order', confirm: 'The order is cancelled and can’t be reopened. Stock isn’t affected.' })}>Cancel order</Button>}
              {canReceive && <Button onClick={() => setReceiving(true)}>Receive delivery</Button>}
              {next && <Button onClick={() => setConfirm(next)}>{next.label}</Button>}
            </>
          ) : undefined
        }
      >
        {po && (
          <div className="flex flex-col gap-6">
            <PoWorkflow status={po.status} />
            {!can('po:transition') && <PermissionNote>Your role can view purchase orders but not progress them.</PermissionNote>}

            <dl className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
              <div><dt className="text-muted">Created</dt><dd className="num">{fmt.date(po.createdAt)}</dd></div>
              <div><dt className="text-muted">Submitted</dt><dd className="num">{po.submittedAt ? fmt.date(po.submittedAt) : '—'}</dd></div>
              <div><dt className="text-muted">Expected</dt><dd className="num">{po.expectedAt ? fmt.date(po.expectedAt) : '—'}</dd></div>
              <div><dt className="text-muted">Received</dt><dd className="num">{po.receivedAt ? fmt.date(po.receivedAt) : '—'}</dd></div>
            </dl>

            <section aria-labelledby="po-lines">
              <h3 id="po-lines" className="mb-2 text-sm font-semibold">Lines</h3>
              <div className="overflow-x-auto rounded-[var(--radius-md)] border border-line">
                <table className="w-full text-[13px]">
                  <thead className="bg-canvas text-xs text-muted">
                    <tr><th className="px-3 py-2 text-left font-medium">Product</th><th className="px-3 py-2 text-right font-medium">Ordered</th><th className="px-3 py-2 text-right font-medium">Received</th><th className="px-3 py-2 text-right font-medium">Cost</th></tr>
                  </thead>
                  <tbody>
                    {po.lines.map((l) => (
                      <tr key={l.productId} className="border-t border-line">
                        <td className="px-3 py-2">{productById.get(l.productId)?.name}</td>
                        <td className="num px-3 py-2 text-right">{l.quantity}</td>
                        <td className="num px-3 py-2 text-right">
                          <span className={l.receivedQuantity >= l.quantity ? 'text-brand' : l.receivedQuantity > 0 ? 'text-warning' : ''}>{l.receivedQuantity}</span>
                        </td>
                        <td className="num px-3 py-2 text-right">{fmt.currencyExact(l.quantity * l.unitCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-line font-medium"><td className="px-3 py-2" colSpan={3}>Total</td><td className="num px-3 py-2 text-right">{fmt.currencyExact(poTotal(po))}</td></tr>
                  </tfoot>
                </table>
              </div>
              {po.notes && <p className="mt-2 text-[13px] text-muted">Note: {po.notes}</p>}
            </section>

            {supplier && (
              <section aria-labelledby="po-supplier" className="rounded-[var(--radius-md)] bg-canvas p-3 text-[13px]">
                <h3 id="po-supplier" className="font-semibold">{supplier.name}</h3>
                <p className="text-muted">{supplier.contactName} · <a className="text-brand hover:underline" href={`mailto:${supplier.email}`}>{supplier.email}</a> · {supplier.phone}</p>
                <p className="text-muted">{supplier.leadTimeDays}-day lead time · {supplier.terms}</p>
              </section>
            )}

            <section aria-labelledby="po-history">
              <h3 id="po-history" className="mb-2 text-sm font-semibold">History</h3>
              {events.isLoading ? <Skeleton className="h-20" /> : (
                <ol className="relative ml-2 border-l border-line">
                  {events.data?.map((e) => (
                    <motion.li key={e.id} className="mb-3 ml-4 text-[13px]" initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={t.card}>
                      <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full border-2 border-surface bg-brand" aria-hidden />
                      <p><span className="font-medium">{STATUS_LABELS[e.toStatus]}</span> <span className="text-muted">by {e.actorName}</span></p>
                      <time className="text-xs text-muted" dateTime={e.createdAt}>{fmt.dateTime(e.createdAt)}</time>
                      {e.note && <p className="text-xs text-muted">{e.note}</p>}
                    </motion.li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </Drawer>

      {po && <ReceiveForm po={po} products={productById} open={receiving} onOpenChange={setReceiving} />}
      {po && confirm && (
        <ConfirmDialog
          open={!!confirm}
          onOpenChange={(o) => !o && setConfirm(null)}
          title={`${confirm.label}?`}
          description={confirm.confirm}
          confirmLabel={confirm.label}
          tone={confirm.to === 'cancelled' ? 'danger' : 'primary'}
          loading={transition.isPending}
          onConfirm={() => runTransition(confirm.to, confirm.label)}
        />
      )}
      {inv.suppliers && inv.products && (
        <NewPoForm open={creating} onOpenChange={setCreating} suppliers={inv.suppliers} products={inv.products} analysis={inv.analysis} onCreated={(p) => { setFilter('draft'); openPo(p.id); }} />
      )}
    </>
  );
}
