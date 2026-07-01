begin;

-- Sprint 5 canonical model. This migration is additive: the MVP classes and
-- class_attendees tables remain the active compatibility store.
create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  brand_id uuid references public.brands(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  timezone text not null default 'Asia/Shanghai',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);

alter table public.coaches add column if not exists home_gym_id uuid references public.gyms(id) on delete set null;
alter table public.members add column if not exists home_gym_id uuid references public.gyms(id) on delete set null;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  category text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gym_id, name)
);

create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  bucket_name text not null,
  object_path text not null,
  file_hash text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  source_type text not null default 'image' check (source_type in ('image', 'csv', 'excel', 'manual')),
  status text not null default 'uploaded' check (status in ('uploaded', 'processing', 'confirmed', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gym_id, file_hash),
  unique (bucket_name, object_path)
);

create table if not exists public.vision_jobs (
  id uuid primary key default gen_random_uuid(),
  upload_id uuid not null references public.uploads(id) on delete cascade,
  provider text not null check (provider in ('mock', 'openai')),
  model text,
  schema_version text not null,
  status text not null default 'queued' check (status in ('queued', 'processing', 'succeeded', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  structured_output jsonb,
  raw_text text,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  primary_coach_id uuid references public.coaches(id) on delete set null,
  upload_id uuid references public.uploads(id) on delete set null,
  starts_at timestamptz not null,
  status text not null default 'confirmed' check (status in ('draft', 'confirmed', 'cancelled')),
  legacy_class_id uuid unique references public.classes(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendances (
  id uuid primary key default gen_random_uuid(),
  class_session_id uuid not null references public.class_sessions(id) on delete cascade,
  member_id uuid references public.members(id) on delete set null,
  captured_username text not null check (length(trim(captured_username)) > 0),
  status text not null check (status in ('checked_in', 'booked', 'absent', 'cancelled', 'unknown')),
  legacy_attendee_id uuid unique references public.class_attendees(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (class_session_id, member_id)
);

create index if not exists class_sessions_gym_starts_idx on public.class_sessions(gym_id, starts_at desc);
create index if not exists attendances_session_status_idx on public.attendances(class_session_id, status);
create index if not exists attendances_member_idx on public.attendances(member_id);
create index if not exists uploads_gym_created_idx on public.uploads(gym_id, created_at desc);
create index if not exists vision_jobs_upload_created_idx on public.vision_jobs(upload_id, created_at desc);

do $$
declare table_name text;
begin
  foreach table_name in array array['gyms', 'courses', 'uploads', 'class_sessions', 'attendances'] loop
    execute format('drop trigger if exists %I on public.%I', 'set_' || table_name || '_updated_at', table_name);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', 'set_' || table_name || '_updated_at', table_name);
  end loop;
end;
$$;

alter table public.gyms enable row level security;
alter table public.courses enable row level security;
alter table public.uploads enable row level security;
alter table public.vision_jobs enable row level security;
alter table public.class_sessions enable row level security;
alter table public.attendances enable row level security;

commit;
