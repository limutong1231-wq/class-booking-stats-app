-- Legacy MVP schema retained for historical reference only.
-- Do not execute this file for new environments.
-- Use: supabase/migrations/202606300001_sprint1_foundation.sql

create extension if not exists "pgcrypto";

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

create table if not exists public.class_attendees (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  username text not null check (length(trim(username)) > 0),
  checked_in boolean not null default true,
  created_at timestamptz not null default now(),
  constraint class_attendees_class_username_key unique (class_id, username)
);

create index if not exists classes_class_time_idx on public.classes(class_time desc);
create index if not exists class_attendees_username_idx on public.class_attendees(username);
create index if not exists class_attendees_checked_in_idx on public.class_attendees(checked_in);

insert into storage.buckets (id, name, public)
values ('class-screenshots', 'class-screenshots', true)
on conflict (id) do update set public = excluded.public;

-- MVP 由服务端 service role 访问数据库；启用 Auth 后再添加面向用户的 RLS policy。
alter table public.classes enable row level security;
alter table public.class_attendees enable row level security;
