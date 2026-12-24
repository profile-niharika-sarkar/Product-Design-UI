-- Public enquiry form: a record of consent and a rate limit. The visitor's details live on the lead, not here.
create table public.enquiries (
  reference       text primary key,
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  ip_hash         text not null,
  consent_version text not null,
  created_at      timestamptz not null default now()
);
create index on public.enquiries (workspace_id, created_at);
create index on public.enquiries (ip_hash, created_at);

-- Records the enquiry unless the sender (5 an hour) or the whole form (60 an hour) is over its limit.
create function public.reserve_enquiry(p_workspace uuid, p_reference text, p_ip_hash text, p_consent_version text)
returns boolean language plpgsql set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(hashtext('enquiry:' || p_workspace));   -- simultaneous requests cannot slip past the count
  if (select count(*) from enquiries where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from enquiries where workspace_id = p_workspace and created_at > now() - interval '1 hour') >= 60
  then return false; end if;
  insert into enquiries (reference, workspace_id, ip_hash, consent_version) values (p_reference, p_workspace, p_ip_hash, p_consent_version);
  return true;
end $$;

alter table public.enquiries enable row level security;
revoke all on public.enquiries from anon, authenticated;
grant select, insert, update, delete on public.enquiries to service_role;
revoke all on function public.reserve_enquiry(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.reserve_enquiry(uuid, text, text, text) to service_role;
