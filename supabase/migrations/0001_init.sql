-- ════════════════════════════════════════════════════════════════
--  CreativeFlow — Supabase schema
--  Run in the Supabase SQL editor (or `supabase db push`).
--
--  Access model
--   • Studio staff  → rows in public.studio_users       → full read/write
--   • Client logins → rows in public.client_users        → read-only on their
--                     own projects + can post (non-internal) feedback
--   • The FIRST user to sign up becomes the studio owner automatically.
-- ════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── Identity mapping ────────────────────────────────────────────
create table if not exists public.studio_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  member_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.client_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  client_id text not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_studio() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.studio_users where user_id = auth.uid());
$$;

create or replace function public.my_client_id() returns text
language sql stable security definer set search_path = public as $$
  select client_id from public.client_users where user_id = auth.uid();
$$;

-- First sign-up bootstraps the studio owner.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.studio_users) then
    insert into public.studio_users (user_id) values (new.id);
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Core tables (text ids so demo seed ids round-trip) ──────────
create table if not exists public.members (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  role text not null check (role in ('owner','designer','editor','motion','producer')),
  initials text not null,
  hourly_rate numeric not null default 0,
  weekly_capacity numeric not null default 40
);

create table if not exists public.clients (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  company text not null,
  email text not null default '',
  phone text not null default '',
  status text not null default 'active' check (status in ('active','lead','archived')),
  accent text not null default '#6366f1',
  created_at timestamptz not null default now()
);

create table if not exists public.client_logs (
  id text primary key default gen_random_uuid()::text,
  client_id text not null references public.clients(id) on delete cascade,
  channel text not null check (channel in ('email','call','meeting','slack','whatsapp')),
  summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.packages (
  id text primary key default gen_random_uuid()::text,
  client_id text not null references public.clients(id) on delete cascade,
  name text not null,
  price numeric not null default 0,
  currency text not null default 'USD',
  items jsonb not null default '[]'::jsonb,   -- [{label, qty, done}]
  created_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id text primary key default gen_random_uuid()::text,
  package_id text not null references public.packages(id) on delete cascade,
  label text not null,
  percent numeric not null check (percent between 0 and 100),
  status text not null default 'pending' check (status in ('pending','due','paid')),
  due_date date not null,
  paid_at timestamptz,
  position int not null default 0
);

create table if not exists public.projects (
  id text primary key default gen_random_uuid()::text,
  client_id text not null references public.clients(id) on delete cascade,
  package_id text references public.packages(id) on delete set null,
  code text not null,
  name text not null,
  status text not null default 'active' check (status in ('active','paused','delivered')),
  start_date date not null,
  due_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key default gen_random_uuid()::text,
  project_id text not null references public.projects(id) on delete cascade,
  title text not null,
  description text not null default '',
  stage text not null check (stage in ('briefing','storyboard','production','grading','review','approved')),
  service text not null check (service in ('graphic','video','motion','smm','3d','branding')),
  priority text not null default 'normal' check (priority in ('urgent','normal','low')),
  assignee_id text references public.members(id) on delete set null,
  start_date date not null,
  due_date date not null,
  estimate_minutes int not null default 0,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.time_entries (
  id text primary key default gen_random_uuid()::text,
  task_id text not null references public.tasks(id) on delete cascade,
  member_id text not null references public.members(id) on delete cascade,
  started_at timestamptz not null,
  minutes int not null check (minutes >= 0),
  note text not null default '',
  billable boolean not null default true,
  source text not null default 'manual' check (source in ('timer','manual'))
);

create table if not exists public.assets (
  id text primary key default gen_random_uuid()::text,
  project_id text not null references public.projects(id) on delete cascade,
  task_id text references public.tasks(id) on delete set null,
  title text not null,
  kind text not null check (kind in ('video','image','file')),
  created_at timestamptz not null default now()
);

create table if not exists public.asset_versions (
  id text primary key default gen_random_uuid()::text,
  asset_id text not null references public.assets(id) on delete cascade,
  label text not null,                 -- v1.0, v1.1, Final
  url text not null default '',        -- Drive / Dropbox / direct download
  preview_url text not null default '',
  provider text not null default 'direct' check (provider in ('direct','drive','dropbox')),
  size_label text not null default '',
  duration_seconds numeric,
  notes text not null default '',
  is_final boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id text primary key default gen_random_uuid()::text,
  task_id text references public.tasks(id) on delete cascade,
  version_id text references public.asset_versions(id) on delete cascade,
  author_name text not null,
  author_role text not null check (author_role in ('studio','client')),
  body text not null,
  internal boolean not null default false,
  timecode numeric,                    -- seconds, video feedback
  pin_x numeric check (pin_x between 0 and 1),
  pin_y numeric check (pin_y between 0 and 1),
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  check (task_id is not null or version_id is not null)
);

create index if not exists tasks_project_idx on public.tasks(project_id, stage, position);
create index if not exists time_task_idx on public.time_entries(task_id);
create index if not exists versions_asset_idx on public.asset_versions(asset_id);
create index if not exists comments_version_idx on public.comments(version_id);
create index if not exists comments_task_idx on public.comments(task_id);

-- ── Row Level Security ──────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['members','clients','client_logs','packages','milestones','projects',
                           'tasks','time_entries','assets','asset_versions','comments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists studio_all on public.%I', t);
    execute format('create policy studio_all on public.%I for all to authenticated
                    using (public.is_studio()) with check (public.is_studio())', t);
  end loop;
end $$;

alter table public.studio_users enable row level security;
alter table public.client_users enable row level security;
drop policy if exists self_read on public.studio_users;
create policy self_read on public.studio_users for select to authenticated using (user_id = auth.uid() or public.is_studio());
drop policy if exists studio_manage on public.client_users;
create policy studio_manage on public.client_users for all to authenticated using (public.is_studio() or user_id = auth.uid()) with check (public.is_studio());

-- Client portal: read-only scoped to their own client_id.
-- (Internal studio notes, time entries, rates and CRM logs are never exposed.)
drop policy if exists portal_read on public.clients;
create policy portal_read on public.clients for select to authenticated using (id = public.my_client_id());

drop policy if exists portal_read on public.projects;
create policy portal_read on public.projects for select to authenticated using (client_id = public.my_client_id());

drop policy if exists portal_read on public.packages;
create policy portal_read on public.packages for select to authenticated using (client_id = public.my_client_id());

drop policy if exists portal_read on public.milestones;
create policy portal_read on public.milestones for select to authenticated
  using (exists (select 1 from public.packages p where p.id = package_id and p.client_id = public.my_client_id()));

drop policy if exists portal_read on public.tasks;
create policy portal_read on public.tasks for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.client_id = public.my_client_id()));

drop policy if exists portal_read on public.assets;
create policy portal_read on public.assets for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.client_id = public.my_client_id()));

drop policy if exists portal_read on public.asset_versions;
create policy portal_read on public.asset_versions for select to authenticated
  using (exists (select 1 from public.assets a join public.projects p on p.id = a.project_id
                 where a.id = asset_id and p.client_id = public.my_client_id()));

drop policy if exists portal_read on public.comments;
create policy portal_read on public.comments for select to authenticated
  using (internal = false and version_id is not null and exists (
    select 1 from public.asset_versions v join public.assets a on a.id = v.asset_id
      join public.projects p on p.id = a.project_id
    where v.id = version_id and p.client_id = public.my_client_id()));

drop policy if exists portal_write on public.comments;
create policy portal_write on public.comments for insert to authenticated
  with check (author_role = 'client' and internal = false and version_id is not null and exists (
    select 1 from public.asset_versions v join public.assets a on a.id = v.asset_id
      join public.projects p on p.id = a.project_id
    where v.id = version_id and p.client_id = public.my_client_id()));

-- ── Realtime ────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['clients','client_logs','packages','milestones','projects','tasks',
                           'time_entries','assets','asset_versions','comments','members'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
