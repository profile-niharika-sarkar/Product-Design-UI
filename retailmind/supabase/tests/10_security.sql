-- Database security and workflow tests. Run by scripts/test-db.sh after the
-- migrations and seed. Each check raises an exception on failure.
\set ON_ERROR_STOP 1

-- A second organisation with one admin, to prove tenant isolation.
insert into public.organizations (id, name) values ('00000000-0000-4000-8000-0000000000aa', 'Other Org');
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000ab', 'other@example.com');
insert into public.profiles (id, org_id, full_name, email, role)
values ('00000000-0000-4000-8000-0000000000ab', '00000000-0000-4000-8000-0000000000aa', 'Other Admin', 'other@example.com', 'admin');

create or replace function pg_temp.act_as(p_email text) returns void language plpgsql as $$
declare uid uuid;
begin
  select id into uid from auth.users where email = p_email;
  perform set_config('request.jwt.claim.sub', uid::text, false);
  perform set_config('role', 'authenticated', false);
end $$;

create or replace function pg_temp.expect_error(p_sql text, p_label text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'FAIL: % (expected an error, none raised)', p_label;
exception
  when raise_exception then
    if sqlerrm like 'FAIL:%' then raise; end if;
    raise notice 'ok: % (%)', p_label, sqlerrm;
  when others then
    raise notice 'ok: % (%)', p_label, sqlerrm;
end $$;

create or replace function pg_temp.affected(p_sql text) returns bigint language plpgsql as $$
declare n bigint;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function pg_temp.check(p_ok boolean, p_label text) returns void language plpgsql as $$
begin
  if not coalesce(p_ok, false) then raise exception 'FAIL: %', p_label; end if;
  raise notice 'ok: %', p_label;
end $$;

-- 1. Tenant isolation
select pg_temp.act_as('other@example.com');
select pg_temp.check((select count(*) from public.products) = 0, 'other org sees no Northfield products');
select pg_temp.check((select count(*) from public.orders) = 0, 'other org sees no Northfield orders');
reset role;

select pg_temp.act_as('sam@northfield.example');
select pg_temp.check((select count(*) from public.products) = 48, 'viewer sees own org products');
select pg_temp.check((select count(*) from public.profiles) = 4, 'viewer sees only own org team');

-- 2. Role checks in RPCs and policies
select pg_temp.expect_error($q$ select public.adjust_stock((select id from public.products limit 1), 5, 'count', '') $q$, 'viewer cannot adjust stock');
select pg_temp.check(pg_temp.affected($q$ update public.suppliers set lead_time_days = 9 $q$) = 0, 'viewer supplier update changes no rows');
select pg_temp.check(pg_temp.affected($q$ update public.profiles set role = 'admin' $q$) = 0, 'viewer cannot promote anyone');
reset role;

select pg_temp.act_as('other@example.com');
select pg_temp.check(pg_temp.affected($q$ update public.profiles set role = 'viewer' where email = 'leo@northfield.example' $q$) = 0, 'admin of another org cannot change Northfield roles');
reset role;

-- 3. Guarded columns: even a manager cannot bypass the audited functions
select pg_temp.act_as('leo@northfield.example');
select pg_temp.expect_error($q$ update public.products set stock_on_hand = 999 $q$, 'direct stock update is refused');
select pg_temp.expect_error($q$ update public.purchase_orders set status = 'closed' $q$, 'direct PO status update is refused');
select pg_temp.expect_error($q$ insert into public.stock_movements (org_id, product_id, delta, resulting_quantity, reason, actor_name) select org_id, id, 1, 1, 'count', 'x' from public.products limit 1 $q$, 'direct movement insert is refused');
select pg_temp.expect_error($q$ delete from public.po_events $q$, 'audit trail cannot be deleted');

-- Legitimate edits the app makes still work under the column grants.
select pg_temp.check(pg_temp.affected($q$ update public.products set name = name || '', unit_price = unit_price, updated_at = now() where sku = (select min(sku) from public.products) $q$) = 1, 'manager can edit product details');
select pg_temp.check(pg_temp.affected($q$ update public.suppliers set lead_time_days = lead_time_days where name = (select min(name) from public.suppliers) $q$) = 1, 'manager can edit a supplier');
select pg_temp.check(pg_temp.affected($q$ update public.notifications set read_at = now() where read_at is null $q$) > 0, 'member can mark notifications read');
select pg_temp.expect_error($q$ update public.notifications set title = 'x' $q$, 'notification text is read-only');
select pg_temp.expect_error($q$ insert into public.products (org_id, sku, name, category_id, supplier_id, unit_cost, unit_price, stock_on_hand) select org_id, 'NEW-1', 'x', category_id, supplier_id, 1, 2, 500 from public.products limit 1 $q$, 'new products cannot be created with stock');
reset role;

select pg_temp.act_as('amara@northfield.example');
select pg_temp.check(pg_temp.affected($q$ update public.profiles set role = 'analyst' where email = 'sam@northfield.example' $q$) = 1, 'admin can change a role');
select pg_temp.expect_error($q$ update public.profiles set full_name = 'x' $q$, 'profile names are not editable through the API');
reset role;
select pg_temp.act_as('leo@northfield.example');

-- 4. adjust_stock: validates, moves stock, writes the movement
create temp table t_prod as select id, stock_on_hand from public.products where status = 'active' and stock_on_hand > 5 order by sku limit 1;
grant all on t_prod to authenticated;
select public.adjust_stock((select id from t_prod), 7, 'count', 'cycle count');
select pg_temp.check((select p.stock_on_hand from public.products p join t_prod t using (id)) = (select stock_on_hand + 7 from t_prod), 'adjust_stock adds units');
select pg_temp.check((select resulting_quantity from public.stock_movements where product_id = (select id from t_prod) order by created_at desc limit 1) = (select stock_on_hand + 7 from t_prod), 'movement records resulting quantity');
select pg_temp.expect_error($q$ select public.adjust_stock((select id from t_prod), -100000, 'damage', '') $q$, 'cannot remove more than on hand');
select pg_temp.expect_error($q$ select public.adjust_stock((select id from t_prod), 0, 'count', '') $q$, 'zero change rejected');

-- 5. Procurement state machine
create temp table t_po as
  select public.create_purchase_order(p.supplier_id, jsonb_build_array(jsonb_build_object('productId', p.id, 'quantity', 10)), 'test') as po, p.id as product_id, p.stock_on_hand as before
  from public.products p join t_prod t using (id);
grant all on t_po to authenticated;
select pg_temp.check((select (po).status = 'draft' from t_po), 'new PO starts as draft');
select pg_temp.expect_error($q$ select public.transition_purchase_order((select (po).id from t_po), 'closed') $q$, 'draft cannot jump to closed');
select public.transition_purchase_order((select (po).id from t_po), 'submitted');
select public.transition_purchase_order((select (po).id from t_po), 'confirmed');
select public.transition_purchase_order((select (po).id from t_po), 'received', jsonb_build_object((select product_id from t_po)::text, 4));
select pg_temp.check((select status = 'partially_received' from public.purchase_orders where id = (select (po).id from t_po)), 'partial receipt sets partially_received');
select pg_temp.expect_error(format($q$ select public.transition_purchase_order(%L, 'received', jsonb_build_object(%L, 7)) $q$, (select (po).id from t_po), (select product_id from t_po)), 'cannot receive more than ordered');
select public.transition_purchase_order((select (po).id from t_po), 'received', jsonb_build_object((select product_id from t_po)::text, 6));
select pg_temp.check((select status = 'received' from public.purchase_orders where id = (select (po).id from t_po)), 'full receipt sets received');
select pg_temp.check((select p.stock_on_hand from public.products p where id = (select product_id from t_po)) = (select before + 10 from t_po), 'receipts add stock');
select public.transition_purchase_order((select (po).id from t_po), 'closed');
select pg_temp.check((select count(*) from public.po_events where po_id = (select (po).id from t_po)) = 6, 'every transition is audited');
reset role;

select pg_temp.act_as('priya@northfield.example');
select pg_temp.expect_error($q$ select public.create_purchase_order((select supplier_id from public.products limit 1), '[]', '') $q$, 'analyst cannot create POs');
reset role;

