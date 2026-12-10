-- Audited write paths. Each function checks the caller's role, validates input
-- and writes the change plus its audit row in one transaction.
-- The rules mirror src/domain/procurement.ts and src/data/localRepository.ts.

create or replace function public.caller_profile() returns public.profiles
language plpgsql stable security definer set search_path = public as $$
declare p public.profiles;
begin
  select * into p from public.profiles where id = auth.uid();
  if p.id is null then raise exception 'Your session has ended. Sign in again to continue.' using errcode = '28000'; end if;
  return p;
end $$;

-- Stock adjustment ----------------------------------------------------------
create or replace function public.adjust_stock(p_product_id uuid, p_delta int, p_reason public.movement_reason, p_note text)
returns public.stock_movements
language plpgsql security definer set search_path = public as $$
declare
  me public.profiles := public.caller_profile();
  prod public.products;
  mv public.stock_movements;
begin
  if me.role not in ('admin', 'manager') then
    raise exception 'Your role does not allow this action (inventory:adjust). Ask an admin for access.' using errcode = '42501';
  end if;
  if p_delta = 0 then raise exception 'Enter a whole-number change other than zero.' using errcode = '22023'; end if;
  select * into prod from public.products where id = p_product_id and org_id = me.org_id for update;
  if prod.id is null then raise exception 'That product could not be found.' using errcode = 'P0002'; end if;
  if prod.stock_on_hand + p_delta < 0 then
    raise exception 'Only % units are on hand, so you can remove at most %.', prod.stock_on_hand, prod.stock_on_hand using errcode = '22023';
  end if;
  update public.products set stock_on_hand = stock_on_hand + p_delta, updated_at = now() where id = prod.id;
  insert into public.stock_movements (org_id, product_id, delta, resulting_quantity, reason, note, actor_name, created_by)
  values (me.org_id, prod.id, p_delta, prod.stock_on_hand + p_delta, p_reason, coalesce(trim(p_note), ''), me.full_name, me.id)
  returning * into mv;
  if prod.stock_on_hand + p_delta = 0 then
    insert into public.notifications (org_id, severity, title, body, href, action_label)
    values (me.org_id, 'critical', prod.name || ' is out of stock',
            prod.sku || ' reached zero after a stock ' || p_reason || ' by ' || me.full_name || '.',
            '/app/inventory?product=' || prod.id, 'Review product');
  end if;
  return mv;
end $$;

-- Purchase orders -------------------------------------------------------------
create or replace function public.create_purchase_order(p_supplier_id uuid, p_lines jsonb, p_notes text)
returns public.purchase_orders
language plpgsql security definer set search_path = public as $$
declare
  me public.profiles := public.caller_profile();
  po public.purchase_orders;
  line jsonb;
  prod public.products;
begin
  if me.role not in ('admin', 'manager') then
    raise exception 'Your role does not allow this action (po:create). Ask an admin for access.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.suppliers where id = p_supplier_id and org_id = me.org_id) then
    raise exception 'That supplier could not be found.' using errcode = 'P0002';
  end if;
  if jsonb_array_length(coalesce(p_lines, '[]'::jsonb)) = 0 then
    raise exception 'Add at least one line with a quantity above zero.' using errcode = '22023';
  end if;
  insert into public.purchase_orders (org_id, po_number, supplier_id, notes, created_by)
  values (me.org_id, 'PO-' || nextval('public.po_number_seq'), p_supplier_id, coalesce(trim(p_notes), ''), me.full_name)
  returning * into po;
  for line in select * from jsonb_array_elements(p_lines) loop
    select * into prod from public.products where id = (line ->> 'productId')::uuid and org_id = me.org_id;
    if prod.id is null then raise exception 'A product on this order could not be found.' using errcode = 'P0002'; end if;
    if prod.supplier_id <> p_supplier_id then
      raise exception '% isn''t supplied by this supplier.', prod.name using errcode = '22023';
    end if;
    insert into public.purchase_order_lines (org_id, po_id, product_id, quantity, unit_cost)
    values (me.org_id, po.id, prod.id, (line ->> 'quantity')::int, coalesce((line ->> 'unitCost')::numeric, prod.unit_cost));
  end loop;
  insert into public.po_events (org_id, po_id, from_status, to_status, actor_name, note)
  values (me.org_id, po.id, null, 'draft', me.full_name, po.notes);
  return po;
end $$;

create or replace function public.transition_purchase_order(p_po_id uuid, p_to public.po_status, p_received jsonb default '{}'::jsonb, p_note text default '')
returns public.purchase_orders
language plpgsql security definer set search_path = public as $$
declare
  me public.profiles := public.caller_profile();
  po public.purchase_orders;
  ln public.purchase_order_lines;
  qty int;
  any_received boolean := false;
  complete boolean;
  new_status public.po_status := p_to;
  lead int;
begin
  if me.role not in ('admin', 'manager') then
    raise exception 'Your role does not allow this action (po:transition). Ask an admin for access.' using errcode = '42501';
  end if;
  select * into po from public.purchase_orders where id = p_po_id and org_id = me.org_id for update;
  if po.id is null then raise exception 'That purchase order could not be found.' using errcode = 'P0002'; end if;

  if p_to in ('partially_received', 'received') then
    if po.status not in ('confirmed', 'partially_received') then
      raise exception 'A % order can''t be received.', po.status using errcode = '22023';
    end if;
    for ln in select * from public.purchase_order_lines where po_id = po.id for update loop
      qty := coalesce((p_received ->> ln.product_id::text)::int, 0);
      if qty < 0 then raise exception 'Received quantities must be zero or more.' using errcode = '22023'; end if;
      if ln.received_quantity + qty > ln.quantity then
        raise exception 'You can''t receive more than was ordered. Check the quantities and try again.' using errcode = '22023';
      end if;
      if qty > 0 then
        any_received := true;
        update public.purchase_order_lines set received_quantity = received_quantity + qty where id = ln.id;
        update public.products set stock_on_hand = stock_on_hand + qty, updated_at = now() where id = ln.product_id;
        insert into public.stock_movements (org_id, product_id, delta, resulting_quantity, reason, note, actor_name, created_by)
        select me.org_id, ln.product_id, qty, stock_on_hand, 'receipt', 'Received on ' || po.po_number, me.full_name, me.id
        from public.products where id = ln.product_id;
      end if;
    end loop;
    if not any_received then raise exception 'Enter a received quantity for at least one line.' using errcode = '22023'; end if;
    select bool_and(received_quantity >= quantity) into complete from public.purchase_order_lines where po_id = po.id;
    new_status := case when complete then 'received' else 'partially_received' end;
    update public.purchase_orders set status = new_status, received_at = case when complete then now() else received_at end where id = po.id;
    if complete then
      insert into public.notifications (org_id, severity, title, body, href, action_label)
      values (me.org_id, 'success', po.po_number || ' fully received', 'Stock was added for every line on this order.',
              '/app/procurement?po=' || po.id, 'Open purchase order');
    end if;
  else
    if not (
      (po.status = 'draft' and p_to in ('submitted', 'cancelled')) or
      (po.status = 'submitted' and p_to in ('confirmed', 'cancelled')) or
      (po.status = 'confirmed' and p_to = 'cancelled') or
      (po.status = 'received' and p_to = 'closed')
    ) then
      raise exception 'You can''t move an order from % to %.', po.status, p_to using errcode = '22023';
    end if;
    select lead_time_days into lead from public.suppliers where id = po.supplier_id;
    update public.purchase_orders set
      status = p_to,
      submitted_at = case when p_to = 'submitted' then now() else submitted_at end,
      expected_at = case when p_to = 'submitted' then now() + make_interval(days => lead) else expected_at end,
      confirmed_at = case when p_to = 'confirmed' then now() else confirmed_at end,
      closed_at = case when p_to = 'closed' then now() else closed_at end
    where id = po.id;
  end if;

  insert into public.po_events (org_id, po_id, from_status, to_status, actor_name, note)
  values (me.org_id, po.id, po.status, new_status, me.full_name, coalesce(trim(p_note), ''));
  select * into po from public.purchase_orders where id = po.id;
  return po;
end $$;

grant execute on function public.adjust_stock(uuid, int, public.movement_reason, text) to authenticated;
grant execute on function public.create_purchase_order(uuid, jsonb, text) to authenticated;
grant execute on function public.transition_purchase_order(uuid, public.po_status, jsonb, text) to authenticated;

-- Analytics helper: daily units per product, used by the assistant and forecasting
-- so large order histories aren't shipped to the browser.
create or replace function public.daily_product_units(p_since date)
returns table (day date, product_id uuid, units bigint)
language sql stable security invoker set search_path = public as $$
  select (o.placed_at at time zone 'utc')::date, oi.product_id, sum(oi.quantity)
  from public.orders o join public.order_items oi on oi.order_id = o.id
  where o.placed_at >= p_since
  group by 1, 2
$$;
