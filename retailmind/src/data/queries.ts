import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { addDays, dayKey, startOfDayUTC } from '@/domain/dates.ts';
import { analyzeAll, type ProductAnalysis } from '@/domain/inventory.ts';
import { onOrderByProduct } from '@/domain/procurement.ts';
import type {
  ProductInput,
  PurchaseOrderInput,
  Role,
  StockAdjustmentInput,
  SupplierInput,
  TransitionInput,
} from '@/domain/types.ts';
import { useToast } from '@/components/ui/toast.tsx';
import { useRepository } from './RepositoryContext.tsx';

/** Days of order history loaded: 90-day views plus an equal comparison period and forecast history. */
export const ORDER_HISTORY_DAYS = 200;

export const qk = {
  org: ['org'] as const,
  team: ['team'] as const,
  categories: ['categories'] as const,
  suppliers: ['suppliers'] as const,
  products: ['products'] as const,
  orders: ['orders'] as const,
  movements: (productId?: string) => ['movements', productId ?? 'all'] as const,
  pos: ['purchase-orders'] as const,
  poEvents: (id: string) => ['po-events', id] as const,
  notifications: ['notifications'] as const,
};

export function useOrganization() {
  const repo = useRepository();
  return useQuery({ queryKey: qk.org, queryFn: () => repo.getOrganization(), staleTime: Infinity });
}
export function useTeam() {
  const repo = useRepository();
  return useQuery({ queryKey: qk.team, queryFn: () => repo.listTeam() });
}
export function useCategories() {
  const repo = useRepository();
  return useQuery({ queryKey: qk.categories, queryFn: () => repo.listCategories(), staleTime: Infinity });
}
export function useSuppliers() {
  const repo = useRepository();
  return useQuery({ queryKey: qk.suppliers, queryFn: () => repo.listSuppliers() });
}
export function useProducts() {
  const repo = useRepository();
  return useQuery({ queryKey: qk.products, queryFn: () => repo.listProducts() });
}
export function useOrders() {
  const repo = useRepository();
  return useQuery({
    queryKey: qk.orders,
    queryFn: () => repo.listOrders(addDays(startOfDayUTC(new Date()), -(ORDER_HISTORY_DAYS - 1))),
    staleTime: 5 * 60_000,
  });
}
export function useMovements(productId?: string) {
  const repo = useRepository();
  return useQuery({ queryKey: qk.movements(productId), queryFn: () => repo.listMovements(productId) });
}
export function usePurchaseOrders() {
  const repo = useRepository();
  return useQuery({ queryKey: qk.pos, queryFn: () => repo.listPurchaseOrders() });
}
export function usePoEvents(id: string | null) {
  const repo = useRepository();
  return useQuery({ queryKey: qk.poEvents(id ?? ''), queryFn: () => repo.listPoEvents(id!), enabled: !!id });
}
export function useNotifications() {
  const repo = useRepository();
  return useQuery({ queryKey: qk.notifications, queryFn: () => repo.listNotifications(), refetchInterval: 60_000 });
}

/**
 * Inventory analysis for every product: demand, forecast, cover, reorder point
 * and recommendation. Derived from the same records every page reads, so the
 * dashboard, inventory list, forecasting page and assistant always agree.
 */
export function useInventoryAnalysis() {
  const products = useProducts();
  const suppliers = useSuppliers();
  const orders = useOrders();
  const pos = usePurchaseOrders();
  const today = dayKey(new Date());
  const analysis = useMemo<Map<string, ProductAnalysis> | undefined>(() => {
    if (!products.data || !suppliers.data || !orders.data || !pos.data) return undefined;
    return analyzeAll(products.data, suppliers.data, orders.data, onOrderByProduct(pos.data), new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.data, suppliers.data, orders.data, pos.data, today]);
  const queries = [products, suppliers, orders, pos];
  return {
    analysis,
    products: products.data,
    suppliers: suppliers.data,
    orders: orders.data,
    purchaseOrders: pos.data,
    isLoading: queries.some((q) => q.isLoading),
    error: queries.find((q) => q.error)?.error ?? null,
    refetch: () => queries.forEach((q) => void q.refetch()),
  };
}

function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : 'Something went wrong. Try again.';
}

// ---- Mutations: the UI only reflects a change after the adapter confirms it. ----

export function useAdjustStock() {
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: StockAdjustmentInput) => repo.adjustStock(input),
    onSuccess: ({ product, movement }) => {
      void qc.invalidateQueries({ queryKey: qk.products });
      void qc.invalidateQueries({ queryKey: ['movements'] });
      void qc.invalidateQueries({ queryKey: qk.notifications });
      toast.success('Stock updated', `${product.name}: ${movement.delta > 0 ? '+' : ''}${movement.delta} → ${product.stockOnHand} on hand.`);
    },
    onError: (e) => toast.error('Stock wasn’t changed', errorMessage(e)),
  });
}

export function useCreateProduct() {
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: ProductInput) => repo.createProduct(input),
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: qk.products });
      void qc.invalidateQueries({ queryKey: ['movements'] });
      toast.success('Product added', `${p.name} (${p.sku}) is now in your catalogue.`);
    },
    onError: (e) => toast.error('Product wasn’t added', errorMessage(e)),
  });
}

export function useUpdateProduct() {
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Omit<ProductInput, 'stockOnHand'> }) => repo.updateProduct(id, input),
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: qk.products });
      toast.success('Product saved', `${p.name} was updated.`);
    },
    onError: (e) => toast.error('Changes weren’t saved', errorMessage(e)),
  });
}

export function useSetProductStatus() {
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'archived' }) => repo.setProductStatus(id, status),
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: qk.products });
      toast.success(p.status === 'archived' ? 'Product archived' : 'Product restored', p.name);
    },
    onError: (e) => toast.error('Status wasn’t changed', errorMessage(e)),
  });
}

export function useSaveSupplier() {
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: SupplierInput }) => (id ? repo.updateSupplier(id, input) : repo.createSupplier(input)),
    onSuccess: (s, vars) => {
      void qc.invalidateQueries({ queryKey: qk.suppliers });
      toast.success(vars.id ? 'Supplier saved' : 'Supplier added', s.name);
    },
    onError: (e) => toast.error('Supplier wasn’t saved', errorMessage(e)),
  });
}

export function useCreatePurchaseOrder() {
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: PurchaseOrderInput) => repo.createPurchaseOrder(input),
    onSuccess: (po) => {
      void qc.invalidateQueries({ queryKey: qk.pos });
      toast.success(`${po.poNumber} created as a draft`, 'Review it, then submit it to the supplier.');
    },
    onError: (e) => toast.error('Purchase order wasn’t created', errorMessage(e)),
  });
}

export function useTransitionPurchaseOrder() {
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: TransitionInput) => repo.transitionPurchaseOrder(input),
    onSuccess: (po) => {
      void qc.invalidateQueries({ queryKey: qk.pos });
      void qc.invalidateQueries({ queryKey: qk.poEvents(po.id) });
      void qc.invalidateQueries({ queryKey: qk.products });
      void qc.invalidateQueries({ queryKey: ['movements'] });
      void qc.invalidateQueries({ queryKey: qk.notifications });
    },
    onError: (e) => toast.error('Status wasn’t changed', errorMessage(e)),
  });
}

export function useMarkNotification() {
  const repo = useRepository();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) => repo.markNotificationRead(id, read),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.notifications }),
  });
}

export function useMarkAllNotifications() {
  const repo = useRepository();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repo.markAllNotificationsRead(),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.notifications }),
  });
}

export function useUpdateMemberRole() {
  const repo = useRepository();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => repo.updateMemberRole(id, role),
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: qk.team });
      toast.success('Role updated', `${p.fullName} is now ${p.role}.`);
    },
    onError: (e) => toast.error('Role wasn’t changed', errorMessage(e)),
  });
}
