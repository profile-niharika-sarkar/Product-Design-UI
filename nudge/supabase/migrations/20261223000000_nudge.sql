-- Nudge: one row per record, one version counter per workspace.
--
-- Only the Nudge server (service_role) may touch these tables. RLS is on with no policies, so the
-- anon and authenticated keys can read and write nothing, even with a valid user token.
--
-- The server loads a workspace, runs the CRM engine on it, then calls commit_workspace() with the
-- version it read. If someone else saved in between, the commit is refused and the server retries.

create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  config      jsonb  not null,
  version     bigint not null default 1,
  last_digest text,
  join_code   text   not null unique default encode(extensions.gen_random_bytes(8), 'hex'),
  created_at  timestamptz not null default now()
);

create table public.members (
  user_id      uuid primary key references auth.users (id) on delete cascade,   -- one workspace per person
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null check (length(name) between 1 and 80),
  role         text not null check (role in ('owner', 'member')),
  phone        text check (phone ~ '^\+\d{11,15}$'),
  created_at   timestamptz not null default now(),
  unique (workspace_id, phone)
);
create index on public.members (workspace_id);

create table public.leads (
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  id              text not null,
  name            text not null,
  phone           text,
  value           numeric not null default 0 check (value >= 0),
  stage           text not null,
  owner_id        uuid,
  source          text,
  lost_reason     text,
  created_at      timestamptz not null,
  updated_at      timestamptz not null,
  last_touch_at   timestamptz not null,
  last_inbound_at timestamptz,
  stage_at        timestamptz,
  won_at          timestamptz,
  closed_at       timestamptz,
  primary key (workspace_id, id),
  unique (workspace_id, phone)
);

create table public.reminders (
  workspace_id uuid not null,
  id           text not null,
  contact_id   text not null,
  owner_id     uuid,
  at           timestamptz not null,
  text         text not null,
  status       text not null check (status in ('open', 'done')),
  created_at   timestamptz not null,
  notified_at  timestamptz,
  done_at      timestamptz,
  closed_by    text,
  primary key (workspace_id, id),
  foreign key (workspace_id, contact_id) references public.leads (workspace_id, id) on delete cascade
);
create index on public.reminders (workspace_id, contact_id);
create index reminders_due on public.reminders (at) where status = 'open' and notified_at is null;

create table public.events (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  id           text not null,
  at           timestamptz not null,
  contact_id   text,
  contact_name text,
  actor_id     text,
  actor_name   text,
  type         text not null,
  text         text not null,
  data         jsonb,
  primary key (workspace_id, id),
  foreign key (workspace_id, contact_id) references public.leads (workspace_id, id) on delete cascade
);
create index on public.events (workspace_id, at desc);
create index on public.events (workspace_id, contact_id);

-- Chat threads: 'actor:<user id>' (a teammate and Nudge) or 'cust:<phone>' (a customer and the business).
create table public.messages (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  id           text not null,
  seq          bigint generated always as identity,
  thread_id    text not null,
  at           timestamptz not null,
  sender       text not null,
  body         jsonb not null default '{}',
  primary key (workspace_id, id)
);
create index on public.messages (workspace_id, thread_id, seq desc);

-- "Sent by Nudge". status: not_connected (WhatsApp is off), queued, sent, failed.
create table public.outbox (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  id           text not null,
  at           timestamptz not null,
  kind         text not null,
  recipient    text,
  to_name      text,
  contact_id   text,
  text         text not null,
  status       text not null default 'not_connected',
  error        text,
  primary key (workspace_id, id),
  foreign key (workspace_id, contact_id) references public.leads (workspace_id, id) on delete cascade
);
create index on public.outbox (workspace_id, at desc);
create index on public.outbox (workspace_id, contact_id);

create table public.undo_stacks (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id     text not null,
  entries      jsonb not null,
  primary key (workspace_id, actor_id)
);

-- WhatsApp messages waiting to go out. Written in the same transaction as the change that caused them.
create table public.deliveries (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  outbox_id       text,
  to_phone        text not null,
  body            text not null,
  status          text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed')),
  attempts        int  not null default 0,
  next_attempt_at timestamptz not null default now(),
  error           text,
  wa_message_id   text,
  created_at      timestamptz not null default now()
);
create index deliveries_due on public.deliveries (next_attempt_at) where status in ('queued', 'sending');
create index on public.deliveries (workspace_id);
create index on public.deliveries (created_at);

-- WhatsApp redelivers webhooks. Each message id is handled once.
create table public.inbound_messages (
  id           text primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  received_at  timestamptz not null default now()
);
create index on public.inbound_messages (workspace_id);
create index on public.inbound_messages (received_at);

/* ── reading ─────────────────────────────────────────────────────────────── */

-- Everything the engine needs, in one round trip. If the caller already holds p_known, only the version returns.
-- History is capped to the newest rows; p_full lifts the cap for backups.
create function public.load_workspace(p_workspace uuid, p_known bigint default null, p_full boolean default false)
returns jsonb language plpgsql stable set search_path = public, pg_temp as $$
declare w public.workspaces;
begin
  select * into w from workspaces where id = p_workspace;
  if not found then return null; end if;
  if w.version = p_known then return jsonb_build_object('id', w.id, 'version', w.version); end if;
  return jsonb_build_object(
    'id', w.id, 'version', w.version, 'config', w.config, 'last_digest', w.last_digest,
    'members',   (select coalesce(jsonb_agg(to_jsonb(m) order by m.created_at, m.user_id), '[]') from members m where workspace_id = w.id),
    'leads',     (select coalesce(jsonb_agg(to_jsonb(l) order by l.created_at, l.id), '[]') from leads l where workspace_id = w.id),
    'reminders', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at, r.id), '[]') from reminders r where workspace_id = w.id),
    'events',    (select coalesce(jsonb_agg(to_jsonb(e) order by e.at, e.id), '[]') from
                   (select * from events where workspace_id = w.id order by at desc limit case when p_full then null else 5000 end) e),
    'outbox',    (select coalesce(jsonb_agg(to_jsonb(o) order by o.at, o.id), '[]') from
                   (select * from outbox where workspace_id = w.id order by at desc limit case when p_full then null else 1000 end) o),
    'messages',  (select coalesce(jsonb_agg(to_jsonb(x) - 'rn' order by x.seq), '[]') from
                   (select m.*, row_number() over (partition by thread_id order by seq desc) rn from messages m where workspace_id = w.id) x
                   where p_full or x.rn <= 200),
    'undo',      (select coalesce(jsonb_object_agg(actor_id, entries), '{}') from undo_stacks where workspace_id = w.id)
  );
end $$;

-- The same, starting from a signed-in user. Null when they have no workspace yet.
create function public.load_for_user(p_user uuid, p_known_id uuid default null, p_known bigint default null, p_full boolean default false)
returns jsonb language sql stable set search_path = public, pg_temp as $$
  select load_workspace(m.workspace_id, case when m.workspace_id = p_known_id then p_known end, p_full) || jsonb_build_object('role', m.role)
  from members m where m.user_id = p_user;
$$;

/* ── writing ─────────────────────────────────────────────────────────────── */

-- Applies one engine transaction atomically: { config, last_digest, replace, <table>: { put: [rows], del: [ids] }, undo, queue }.
create function public.commit_workspace(p_workspace uuid, p_expected bigint, p_changes jsonb, p_inbound_id text default null)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare v bigint; t text; cols text; sets text;
begin
  select version into v from workspaces where id = p_workspace for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'missing'); end if;

  if p_inbound_id is not null then
    insert into inbound_messages (id, workspace_id) values (p_inbound_id, p_workspace) on conflict do nothing;
    if not found then return jsonb_build_object('ok', false, 'reason', 'duplicate'); end if;
  end if;
  if v <> p_expected then
    if p_inbound_id is not null then delete from inbound_messages where id = p_inbound_id; end if;
    return jsonb_build_object('ok', false, 'reason', 'stale');
  end if;

  if coalesce((p_changes->>'replace')::boolean, false) then
    delete from deliveries where workspace_id = p_workspace;
    delete from undo_stacks where workspace_id = p_workspace;
    delete from outbox where workspace_id = p_workspace;
    delete from messages where workspace_id = p_workspace;
    delete from events where workspace_id = p_workspace;
    delete from leads where workspace_id = p_workspace;   -- cascades to reminders
  end if;

  -- Children go first when deleting; parents go first when writing.
  foreach t in array array['outbox', 'messages', 'events', 'reminders', 'leads'] loop
    if p_changes->t ? 'del' then
      execute format('delete from %I where workspace_id = $1 and id in (select jsonb_array_elements_text($2))', t) using p_workspace, p_changes->t->'del';
    end if;
  end loop;
  foreach t in array array['leads', 'reminders', 'events', 'messages', 'outbox'] loop
    if p_changes->t ? 'put' then
      select string_agg(quote_ident(column_name), ', '), string_agg(format('%1$I = excluded.%1$I', column_name), ', ') filter (where column_name <> 'id')
        into cols, sets from information_schema.columns
        where table_schema = 'public' and table_name = t and column_name not in ('workspace_id', 'seq');
      execute format('insert into %1$I (workspace_id, %2$s) select $1, %2$s from jsonb_populate_recordset(null::%1$I, $2) on conflict (workspace_id, id) do update set %3$s', t, cols, sets)
        using p_workspace, p_changes->t->'put';
    end if;
  end loop;

  if p_changes ? 'undo' then
    insert into undo_stacks (workspace_id, actor_id, entries) select p_workspace, key, value from jsonb_each(p_changes->'undo')
      on conflict (workspace_id, actor_id) do update set entries = excluded.entries;
  end if;
  if p_changes ? 'queue' then
    insert into deliveries (workspace_id, outbox_id, to_phone, body)
      select p_workspace, q->>'outbox_id', q->>'to_phone', q->>'body' from jsonb_array_elements(p_changes->'queue') q;
  end if;

  update workspaces set version = v + 1, config = coalesce(p_changes->'config', config),
    last_digest = case when p_changes ? 'last_digest' then p_changes->>'last_digest' else last_digest end
    where id = p_workspace;
  return jsonb_build_object('ok', true, 'version', v + 1);
end $$;

/* ── people ──────────────────────────────────────────────────────────────── */

create function public.create_workspace(p_user uuid, p_name text, p_phone text, p_config jsonb)
returns uuid language plpgsql set search_path = public, pg_temp as $$
declare w uuid;
begin
  insert into workspaces (config) values (p_config) returning id into w;
  insert into members (user_id, workspace_id, name, role, phone) values (p_user, w, p_name, 'owner', p_phone);
  return w;
end $$;

create function public.join_workspace(p_user uuid, p_code text, p_name text, p_phone text)
returns uuid language plpgsql set search_path = public, pg_temp as $$
declare w uuid;
begin
  update workspaces set version = version + 1 where join_code = p_code returning id into w;
  if w is null then return null; end if;
  insert into members (user_id, workspace_id, name, role, phone) values (p_user, w, p_name, 'member', p_phone);
  return w;
end $$;

-- Returns 'ok', 'missing' or 'last_owner'. The row lock on the workspace serialises concurrent demotions.
create function public.update_member(p_workspace uuid, p_member uuid, p_name text, p_phone text, p_role text)
returns text language plpgsql set search_path = public, pg_temp as $$
begin
  perform 1 from workspaces where id = p_workspace for update;
  if not exists (select 1 from members where workspace_id = p_workspace and user_id = p_member) then return 'missing'; end if;
  if p_role <> 'owner' and not exists (select 1 from members where workspace_id = p_workspace and role = 'owner' and user_id <> p_member) then return 'last_owner'; end if;
  update members set name = p_name, phone = p_phone, role = p_role where workspace_id = p_workspace and user_id = p_member;
  update workspaces set version = version + 1 where id = p_workspace;
  return 'ok';
end $$;

-- Their leads and follow-ups go to p_heir, so nothing is left without an owner.
create function public.remove_member(p_workspace uuid, p_member uuid, p_heir uuid)
returns text language plpgsql set search_path = public, pg_temp as $$
begin
  perform 1 from workspaces where id = p_workspace for update;
  if not exists (select 1 from members where workspace_id = p_workspace and user_id = p_member) then return 'missing'; end if;
  if not exists (select 1 from members where workspace_id = p_workspace and role = 'owner' and user_id <> p_member) then return 'last_owner'; end if;
  update leads set owner_id = p_heir where workspace_id = p_workspace and owner_id = p_member;
  update reminders set owner_id = p_heir where workspace_id = p_workspace and owner_id = p_member;
  delete from undo_stacks where workspace_id = p_workspace and actor_id = p_member::text;
  delete from messages where workspace_id = p_workspace and thread_id = 'actor:' || p_member;
  delete from members where user_id = p_member;
  update workspaces set version = version + 1 where id = p_workspace;
  return 'ok';
end $$;

/* ── scheduled work ──────────────────────────────────────────────────────── */

create function public.local_time(p_tz text) returns timestamp language plpgsql stable set search_path = public, pg_temp as $$
begin
  return now() at time zone coalesce(nullif(p_tz, ''), 'UTC');
exception when others then return now() at time zone 'UTC';   -- one bad time zone must not stop everyone's reminders
end $$;

create function public.workspaces_due(p_limit int default 50)
returns setof uuid language sql volatile set search_path = public, pg_temp as $$
  select id from (
    select r.workspace_id as id from reminders r where r.status = 'open' and r.notified_at is null and r.at <= now()
    union select d.workspace_id from deliveries d where d.status in ('queued', 'sending') and d.next_attempt_at <= now()
    union select w.id from workspaces w cross join lateral local_time(w.config->>'timezone') t
      where extract(hour from t) >= (w.config->>'digestHour')::int and w.last_digest is distinct from to_char(t, 'YYYY-MM-DD')
  ) due order by random() limit p_limit;
$$;

-- Takes a two-minute lease, so a crashed sender's messages are picked up again and two senders never overlap.
create function public.claim_deliveries(p_workspace uuid, p_limit int default 20)
returns setof public.deliveries language sql set search_path = public, pg_temp as $$
  update deliveries set status = 'sending', attempts = attempts + 1, next_attempt_at = now() + interval '2 minutes'
  where id in (select id from deliveries where workspace_id = p_workspace and status in ('queued', 'sending') and next_attempt_at <= now()
               order by created_at limit p_limit for update skip locked)
  returning *;
$$;

create function public.finish_delivery(p_id uuid, p_status text, p_error text default null, p_wa_message_id text default null)
returns void language plpgsql set search_path = public, pg_temp as $$
declare d public.deliveries;
begin
  update deliveries set status = p_status, error = p_error, wa_message_id = p_wa_message_id,
    next_attempt_at = now() + interval '1 minute' * power(3, attempts) where id = p_id returning * into d;
  if d.outbox_id is null then return; end if;
  update workspaces set version = version + 1 where id = d.workspace_id;
  update outbox set status = p_status, error = p_error where workspace_id = d.workspace_id and id = d.outbox_id;
end $$;

create function public.housekeeping() returns void language sql set search_path = public, pg_temp as $$
  delete from deliveries where created_at < now() - interval '30 days';
  delete from inbound_messages where received_at < now() - interval '30 days';
$$;

/* ── access ──────────────────────────────────────────────────────────────── */

do $$
declare x record;
begin
  for x in select unnest(array['workspaces','members','leads','reminders','events','messages','outbox','undo_stacks','deliveries','inbound_messages']) as t loop
    execute format('alter table public.%I enable row level security', x.t);
    execute format('revoke all on public.%I from anon, authenticated', x.t);
    execute format('grant select, insert, update, delete on public.%I to service_role', x.t);
  end loop;
  for x in select p.oid::regprocedure as f from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname = any (array['load_workspace','load_for_user','commit_workspace','create_workspace','join_workspace','update_member','remove_member','local_time','workspaces_due','claim_deliveries','finish_delivery','housekeeping']) loop
    execute format('revoke all on function %s from public, anon, authenticated', x.f);
    execute format('grant execute on function %s to service_role', x.f);
  end loop;
end $$;
