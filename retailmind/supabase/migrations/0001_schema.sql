-- RetailMind schema. Every business table carries org_id; RLS (0002) scopes rows to the caller's organisation.

create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'manager', 'analyst', 'viewer');
create type public.po_status as enum ('draft', 'submitted', 'confirmed', 'partially_received', 'received', 'closed', 'cancelled');
create type public.movement_reason as enum ('adjustment', 'count', 'damage', 'receipt', 'return');
create type public.severity as enum ('info', 'success', 'warning', 'critical');
create type public.sales_channel as enum ('store', 'online');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  full_name text not null,
  email text not null,
  role public.app_role not null default 'viewer',
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  unique (org_id, name)
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  contact_name text not null default '',
  email text not null default '',
  phone text not null default '',
  lead_time_days int not null check (lead_time_days between 1 and 180),
  terms text not null default 'Net 30',
  country text not null default '',
  created_at timestamptz not null default now(),
  unique (org_id, name)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  sku text not null,
  name text not null,
  category_id uuid not null references public.categories (id),
  supplier_id uuid not null references public.suppliers (id),
  unit_cost numeric(12, 2) not null check (unit_cost >= 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  stock_on_hand int not null default 0 check (stock_on_hand >= 0),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, sku)
);
create index on public.products (org_id, supplier_id);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  delta int not null check (delta <> 0),
  resulting_quantity int not null check (resulting_quantity >= 0),
  reason public.movement_reason not null,
  note text not null default '',
  actor_name text not null,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
create index on public.stock_movements (org_id, product_id, created_at desc);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  order_number text not null,
  placed_at timestamptz not null,
  channel public.sales_channel not null,
  unique (org_id, order_number)
);
create index on public.orders (org_id, placed_at);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity int not null check (quantity > 0),
  unit_price numeric(12, 2) not null,
  unit_cost numeric(12, 2) not null
);
create index on public.order_items (order_id);
create index on public.order_items (org_id, product_id);

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  po_number text not null,
  supplier_id uuid not null references public.suppliers (id),
  status public.po_status not null default 'draft',
  notes text not null default '',
  created_by text not null,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  confirmed_at timestamptz,
  expected_at timestamptz,
  received_at timestamptz,
  closed_at timestamptz,
  unique (org_id, po_number)
);

create table public.purchase_order_lines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  po_id uuid not null references public.purchase_orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity int not null check (quantity > 0),
  received_quantity int not null default 0 check (received_quantity >= 0),
  unit_cost numeric(12, 2) not null,
  check (received_quantity <= quantity),
  unique (po_id, product_id)
);

-- Append-only audit trail of PO status changes.
create table public.po_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  po_id uuid not null references public.purchase_orders (id) on delete cascade,
  from_status public.po_status,
  to_status public.po_status not null,
  actor_name text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index on public.po_events (po_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  severity public.severity not null,
  title text not null,
  body text not null,
  href text,
  action_label text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (org_id, created_at desc);

create sequence public.po_number_seq start 2000;
