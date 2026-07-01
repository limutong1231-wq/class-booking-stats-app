begin;

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Tenant and organization layer.
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  timezone text not null default 'Asia/Shanghai',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'coach' check (role in ('owner', 'admin', 'coach', 'viewer')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  brand_id uuid references public.brands(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  external_ref text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, brand_id, name)
);

create table if not exists public.coaches (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) > 0),
  external_ref text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) > 0),
  normalized_name text not null check (length(trim(normalized_name)) > 0),
  status text not null default 'active' check (status in ('active', 'inactive', 'merged')),
  merged_into_member_id uuid references public.members(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.member_aliases (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  alias text not null check (length(trim(alias)) > 0),
  normalized_alias text not null check (length(trim(normalized_alias)) > 0),
  source text not null default 'manual',
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  created_at timestamptz not null default now(),
  check (valid_to is null or valid_to > valid_from),
  unique (workspace_id, normalized_alias, valid_from)
);

create table if not exists public.course_types (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  brand_id uuid references public.brands(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, brand_id, name)
);

-- Import provenance layer. Screenshot, CSV and manual input share this pipeline.
create table if not exists public.imports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  source_type text not null check (source_type in ('image', 'csv', 'excel', 'manual', 'api')),
  status text not null default 'uploaded' check (status in ('uploaded', 'processing', 'needs_review', 'confirmed', 'failed', 'cancelled')),
  dedupe_key text,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  confirmed_by uuid references auth.users(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, dedupe_key)
);

create table if not exists public.source_files (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  import_id uuid not null references public.imports(id) on delete cascade,
  bucket_name text not null,
  object_path text not null,
  file_hash text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  created_at timestamptz not null default now(),
  unique (bucket_name, object_path),
  unique (workspace_id, file_hash)
);

create table if not exists public.ai_extraction_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  import_id uuid not null references public.imports(id) on delete cascade,
  provider text not null,
  model text not null,
  schema_version text not null default '1',
  status text not null default 'processing' check (status in ('processing', 'succeeded', 'failed')),
  confidence numeric(5,4) check (confidence is null or confidence between 0 and 1),
  raw_text text,
  structured_output jsonb,
  error_message text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Existing MVP tables are created when missing and only extended when already present.
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  course_name text not null,
  class_time timestamptz not null,
  store_name text not null default '',
  coach_name text not null default '',
  source_image_url text not null,
  image_hash text not null unique,
  raw_ocr_text text,
  created_at timestamptz not null default now()
);

alter table public.classes
  add column if not exists workspace_id uuid references public.workspaces(id) on delete restrict,
  add column if not exists brand_id uuid references public.brands(id) on delete set null,
  add column if not exists store_id uuid references public.stores(id) on delete set null,
  add column if not exists course_type_id uuid references public.course_types(id) on delete set null,
  add column if not exists source_import_id uuid references public.imports(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists deleted_at timestamptz;

create table if not exists public.class_attendees (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  username text not null check (length(trim(username)) > 0),
  checked_in boolean not null default true,
  created_at timestamptz not null default now(),
  constraint class_attendees_class_username_key unique (class_id, username)
);

alter table public.class_attendees
  add column if not exists member_id uuid references public.members(id) on delete set null,
  add column if not exists captured_username text,
  add column if not exists attendance_status text,
  add column if not exists source_import_id uuid references public.imports(id) on delete set null,
  add column if not exists confirmed_by uuid references auth.users(id) on delete set null,
  add column if not exists confirmed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

update public.class_attendees
set captured_username = username,
    attendance_status = case when checked_in then 'checked_in' else 'booked' end
where captured_username is null or attendance_status is null;

create or replace function public.sync_attendee_compatibility_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.captured_username is null or length(trim(new.captured_username)) = 0 then
    new.captured_username = new.username;
  end if;
  if new.attendance_status is null then
    new.attendance_status = case when new.checked_in then 'checked_in' else 'booked' end;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_class_attendee_compatibility_fields on public.class_attendees;
create trigger sync_class_attendee_compatibility_fields
before insert or update on public.class_attendees
for each row execute function public.sync_attendee_compatibility_fields();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'class_attendees_attendance_status_check'
      and conrelid = 'public.class_attendees'::regclass
  ) then
    alter table public.class_attendees
      add constraint class_attendees_attendance_status_check
      check (attendance_status in ('booked', 'checked_in', 'absent', 'cancelled'));
  end if;
end;
$$;

create table if not exists public.class_coaches (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  coach_id uuid not null references public.coaches(id) on delete restrict,
  role text not null default 'lead' check (role in ('lead', 'assistant', 'substitute')),
  created_at timestamptz not null default now(),
  unique (class_id, coach_id)
);

create index if not exists classes_class_time_idx on public.classes(class_time desc);
create index if not exists classes_workspace_time_idx on public.classes(workspace_id, class_time desc) where deleted_at is null;
create index if not exists class_attendees_username_idx on public.class_attendees(username);
create index if not exists class_attendees_member_idx on public.class_attendees(member_id);
create index if not exists class_attendees_checked_in_idx on public.class_attendees(checked_in);
create index if not exists imports_workspace_created_idx on public.imports(workspace_id, created_at desc);
create index if not exists ai_extraction_runs_import_idx on public.ai_extraction_runs(import_id, created_at desc);
create index if not exists members_workspace_name_idx on public.members(workspace_id, normalized_name);
create index if not exists member_aliases_lookup_idx on public.member_aliases(workspace_id, normalized_alias) where valid_to is null;

-- Keep updated_at reliable without requiring every caller to set it.
do $$
declare
  table_name text;
begin
  foreach table_name in array array['workspaces', 'brands', 'stores', 'coaches', 'members', 'course_types', 'imports', 'classes', 'class_attendees']
  loop
    execute format('drop trigger if exists %I on public.%I', 'set_' || table_name || '_updated_at', table_name);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', 'set_' || table_name || '_updated_at', table_name);
  end loop;
end;
$$;

-- MVP server access uses the service role. User-facing policies are intentionally deferred until Auth scope is confirmed.
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.brands enable row level security;
alter table public.stores enable row level security;
alter table public.coaches enable row level security;
alter table public.members enable row level security;
alter table public.member_aliases enable row level security;
alter table public.course_types enable row level security;
alter table public.imports enable row level security;
alter table public.source_files enable row level security;
alter table public.ai_extraction_runs enable row level security;
alter table public.classes enable row level security;
alter table public.class_coaches enable row level security;
alter table public.class_attendees enable row level security;

-- Existing upload code expects a public URL. Access will move to signed URLs in a later, explicitly approved phase.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'class-screenshots',
  'class-screenshots',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

commit;
