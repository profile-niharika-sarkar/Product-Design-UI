-- Row level security. Mirrors src/domain/permissions.ts:
-- every member reads their organisation's rows; writes are limited by role,
-- and stock or PO status only change through the SECURITY DEFINER functions in 0003.

create or replace function public.current_org() returns uuid
language sql stable security definer set search_path = public as $$
  select org_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_role_is(roles public.app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = any (roles))
$$;

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_lines enable row level security;
alter table public.po_events enable row level security;
alter table public.notifications enable row level security;

-- Reads: members of the organisation.
create policy "org read" on public.organizations for select using (id = public.current_org());
create policy "org read" on public.profiles for select using (org_id = public.current_org());
create policy "org read" on public.categories for select using (org_id = public.current_org());
create policy "org read" on public.suppliers for select using (org_id = public.current_org());
create policy "org read" on public.products for select using (org_id = public.current_org());
create policy "org read" on public.stock_movements for select using (org_id = public.current_org());
create policy "org read" on public.orders for select using (org_id = public.current_org());
create policy "org read" on public.order_items for select using (org_id = public.current_org());
create policy "org read" on public.purchase_orders for select using (org_id = public.current_org());
create policy "org read" on public.purchase_order_lines for select using (org_id = public.current_org());
create policy "org read" on public.po_events for select using (org_id = public.current_org());
create policy "org read" on public.notifications for select using (org_id = public.current_org());

-- Admins manage roles.
create policy "admin updates roles" on public.profiles for update
  using (org_id = public.current_org() and public.current_role_is(array['admin']::public.app_role[]))
  with check (org_id = public.current_org());

-- Managers and admins maintain suppliers and products (not stock: see adjust_stock()).
create policy "manager writes suppliers" on public.suppliers for insert
  with check (org_id = public.current_org() and public.current_role_is(array['admin', 'manager']::public.app_role[]));
create policy "manager updates suppliers" on public.suppliers for update
  using (org_id = public.current_org() and public.current_role_is(array['admin', 'manager']::public.app_role[]));
create policy "manager writes products" on public.products for insert
  with check (org_id = public.current_org() and public.current_role_is(array['admin', 'manager']::public.app_role[]));
create policy "manager updates products" on public.products for update
  using (org_id = public.current_org() and public.current_role_is(array['admin', 'manager']::public.app_role[]));

-- Anyone in the organisation may mark notifications read.
create policy "member marks read" on public.notifications for update
  using (org_id = public.current_org()) with check (org_id = public.current_org());

-- Column privileges. Supabase grants ALL on public tables to the API roles, and
-- Postgres ignores a column-level REVOKE while a table-level grant remains. So
-- table-level write grants are revoked and only the columns the app edits are
-- granted back. Stock quantity, PO status and the audit tables are reachable
-- only through the SECURITY DEFINER functions in 0003 (tested in supabase/tests).
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;

grant update (role) on public.profiles to authenticated;
grant insert (org_id, name, contact_name, email, phone, lead_time_days, terms, country) on public.suppliers to authenticated;
grant update (name, contact_name, email, phone, lead_time_days, terms, country) on public.suppliers to authenticated;
grant insert (org_id, sku, name, category_id, supplier_id, unit_cost, unit_price, status) on public.products to authenticated;
grant update (sku, name, category_id, supplier_id, unit_cost, unit_price, status, updated_at) on public.products to authenticated;
grant update (read_at) on public.notifications to authenticated;
-- po_events and stock_movements are append-only: no update or delete for anyone through the API.
