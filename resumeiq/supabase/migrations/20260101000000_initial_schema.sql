-- ResumeIQ: tables, constraints, indexes, triggers and Row Level Security.

-- ---------------------------------------------------------------- helpers
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- --------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 200),
  default_career_profile text not null default 'general' check (char_length(default_career_profile) <= 60),
  default_template text not null default 'classic'
    check (default_template in ('classic', 'modern', 'executive', 'technical')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 200))
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------- master resume
create table public.master_resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  contact jsonb not null default '{}' check (jsonb_typeof(contact) = 'object'),
  headline text not null default '' check (char_length(headline) <= 200),
  summary text not null default '' check (char_length(summary) <= 4000),
  custom_sections jsonb not null default '[]' check (jsonb_typeof(custom_sections) = 'array'),
  section_order jsonb not null default '["summary","experience","projects","skills","education","certifications"]'
    check (jsonb_typeof(section_order) = 'array'),
  source_file_path text,
  source_file_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (octet_length(custom_sections::text) <= 60000)
);

-- Child rows carry user_id and reference (id, user_id) so a row can never be
-- attached to a parent owned by somebody else, even by a hand-written request.
create table public.work_experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  master_resume_id uuid not null,
  company text not null default '' check (char_length(company) <= 200),
  title text not null default '' check (char_length(title) <= 200),
  location text not null default '' check (char_length(location) <= 200),
  start_date text not null default '' check (char_length(start_date) <= 40),
  end_date text not null default '' check (char_length(end_date) <= 40),
  is_current boolean not null default false,
  responsibilities text[] not null default '{}',
  achievements text[] not null default '{}',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (master_resume_id, user_id) references public.master_resumes (id, user_id) on delete cascade
);

create table public.education (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  master_resume_id uuid not null,
  institution text not null default '' check (char_length(institution) <= 200),
  degree text not null default '' check (char_length(degree) <= 200),
  field text not null default '' check (char_length(field) <= 200),
  start_date text not null default '' check (char_length(start_date) <= 40),
  end_date text not null default '' check (char_length(end_date) <= 40),
  details text not null default '' check (char_length(details) <= 1000),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (master_resume_id, user_id) references public.master_resumes (id, user_id) on delete cascade
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  master_resume_id uuid not null,
  name text not null check (char_length(name) between 1 and 100),
  category text not null default 'technical' check (category in ('technical', 'soft')),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (master_resume_id, user_id) references public.master_resumes (id, user_id) on delete cascade
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  master_resume_id uuid not null,
  name text not null default '' check (char_length(name) <= 200),
  role text not null default '' check (char_length(role) <= 200),
  url text not null default '' check (char_length(url) <= 500),
  description text not null default '' check (char_length(description) <= 2000),
  technologies text[] not null default '{}',
  bullets text[] not null default '{}',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (master_resume_id, user_id) references public.master_resumes (id, user_id) on delete cascade
);

create table public.certifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  master_resume_id uuid not null,
  name text not null default '' check (char_length(name) <= 200),
  issuer text not null default '' check (char_length(issuer) <= 200),
  issue_date text not null default '' check (char_length(issue_date) <= 40),
  expiry_date text not null default '' check (char_length(expiry_date) <= 40),
  url text not null default '' check (char_length(url) <= 500),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (master_resume_id, user_id) references public.master_resumes (id, user_id) on delete cascade
);

-- -------------------------------------------------------- job descriptions
create table public.job_descriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_title text not null check (char_length(job_title) between 1 and 200),
  company text not null default '' check (char_length(company) <= 200),
  url text not null default '' check (url = '' or (char_length(url) <= 1000 and url ~* '^https?://')),
  description text not null check (char_length(description) between 1 and 20000),
  analysis jsonb check (analysis is null or octet_length(analysis::text) <= 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

-- -------------------------------------------------------- tailored resumes
create table public.tailored_resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_description_id uuid,
  name text not null check (char_length(name) between 1 and 200),
  target_company text not null default '' check (char_length(target_company) <= 200),
  target_title text not null default '' check (char_length(target_title) <= 200),
  -- Copy of the job (title, company, description, analysis) at generation time,
  -- so a resume can still be scored after its job description is deleted.
  job_snapshot jsonb not null default '{}' check (octet_length(job_snapshot::text) <= 120000),
  career_profile text not null default 'general' check (char_length(career_profile) <= 60),
  template text not null default 'classic'
    check (template in ('classic', 'modern', 'executive', 'technical')),
  content jsonb not null check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 250000),
  confirmed_skills jsonb not null default '[]' check (jsonb_typeof(confirmed_skills) = 'array'),
  ats_score int check (ats_score between 0 and 100),
  revision int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (job_description_id, user_id) references public.job_descriptions (id, user_id)
    on delete set null (job_description_id)
);

create table public.resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  resume_id uuid not null,
  version_number int not null check (version_number > 0),
  label text not null default '' check (char_length(label) <= 200),
  template text not null check (template in ('classic', 'modern', 'executive', 'technical')),
  content jsonb not null check (octet_length(content::text) <= 250000),
  ats_score int check (ats_score between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (resume_id, version_number),
  foreign key (resume_id, user_id) references public.tailored_resumes (id, user_id) on delete cascade
);

create table public.ats_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  resume_id uuid not null,
  overall_score int not null check (overall_score between 0 and 100),
  result jsonb not null check (octet_length(result::text) <= 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (resume_id, user_id) references public.tailored_resumes (id, user_id) on delete cascade
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_description_id uuid,
  resume_id uuid,
  company text not null default '' check (char_length(company) <= 200),
  job_title text not null check (char_length(job_title) between 1 and 200),
  url text not null default '' check (url = '' or (char_length(url) <= 1000 and url ~* '^https?://')),
  status text not null default 'saved'
    check (status in ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')),
  applied_on date,
  notes text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (job_description_id, user_id) references public.job_descriptions (id, user_id)
    on delete set null (job_description_id),
  foreign key (resume_id, user_id) references public.tailored_resumes (id, user_id)
    on delete set null (resume_id)
);

-- Durable per-user AI quota and token accounting. Users can read their rows;
-- writes happen only through the functions in the next migration.
create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  operation text not null check (char_length(operation) <= 60),
  model text not null default '',
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- indexes
create index on public.work_experiences (master_resume_id, position);
create index on public.work_experiences (user_id);
create index on public.education (master_resume_id, position);
create index on public.education (user_id);
create index on public.skills (master_resume_id, position);
create index on public.skills (user_id);
create index on public.projects (master_resume_id, position);
create index on public.projects (user_id);
create index on public.certifications (master_resume_id, position);
create index on public.certifications (user_id);
create index on public.job_descriptions (user_id, created_at desc);
create index on public.tailored_resumes (user_id, updated_at desc);
create index on public.tailored_resumes (job_description_id);
create index on public.resume_versions (user_id, created_at desc);
create index on public.ats_analyses (resume_id, created_at desc);
create index on public.ats_analyses (user_id);
create index on public.applications (user_id, created_at desc);
create index on public.applications (resume_id);
create index on public.applications (job_description_id);
create index on public.ai_usage (user_id, created_at desc);

-- -------------------------------------- timestamps, RLS and grants per table
do $$
declare t text;
begin
  foreach t in array array['master_resumes','work_experiences','education','skills','projects',
    'certifications','job_descriptions','tailored_resumes','resume_versions','ats_analyses','applications']
  loop
    execute format('create trigger set_updated_at before update on public.%I
      for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner reads" on public.%I for select to authenticated
      using ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner inserts" on public.%I for insert to authenticated
      with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner updates" on public.%I for update to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "owner deletes" on public.%I for delete to authenticated
      using ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
alter table public.profiles enable row level security;
create policy "owner reads" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "owner updates" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke all on public.profiles from anon, authenticated;
grant select, update on public.profiles to authenticated;

alter table public.ai_usage enable row level security;
create policy "owner reads" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;
