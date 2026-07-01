create table if not exists public.screenshot_uploads (
  id uuid primary key default gen_random_uuid(),
  image_url text not null check (length(trim(image_url)) > 0),
  uploaded_at timestamptz not null default now(),
  upload_status text not null default 'uploaded'
    check (upload_status in ('uploaded', 'recognized', 'recognition_failed'))
);

create index if not exists screenshot_uploads_uploaded_at_idx
  on public.screenshot_uploads (uploaded_at desc);

alter table public.screenshot_uploads enable row level security;

comment on table public.screenshot_uploads is
  'Durable record for every screenshot stored in the class-screenshots bucket.';
