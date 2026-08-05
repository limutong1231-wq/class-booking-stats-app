begin;

create extension if not exists "pgcrypto";

-- SQL equivalent of lib/member-identity.ts#normalizeMemberName.
-- NFKC + trim + collapsed whitespace + case-insensitive exact matching only.
create or replace function public.normalize_member_name(input text)
returns text
language sql
immutable
strict
set search_path = public
as $$
  select lower(regexp_replace(btrim(normalize(input, NFKC)), '[[:space:]]+', ' ', 'g'));
$$;

insert into public.workspaces (name, slug, timezone)
values ('Coach Insight', 'coach-insight', 'Asia/Shanghai')
on conflict (slug) do nothing;

update public.classes
set workspace_id = (select id from public.workspaces where slug = 'coach-insight'),
    updated_at = now()
where workspace_id is null;

create index if not exists members_workspace_normalized_status_idx
  on public.members (workspace_id, normalized_name, status);
create index if not exists class_attendees_member_class_idx
  on public.class_attendees (member_id, class_id);
create index if not exists class_attendees_unlinked_normalized_idx
  on public.class_attendees (public.normalize_member_name(coalesce(captured_username, username)))
  where member_id is null;

create table if not exists public.member_identity_audits (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null,
  operation_type text not null check (operation_type in ('dry_run', 'backfill', 'merge_preview', 'merge', 'rollback')),
  source_member_ids uuid[] not null default '{}'::uuid[],
  target_member_id uuid references public.members(id) on delete set null,
  affected_attendance_count integer not null default 0 check (affected_attendance_count >= 0),
  actor text not null default 'system',
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists member_identity_audits_batch_created_idx
  on public.member_identity_audits (batch_id, created_at desc);

alter table public.member_identity_audits enable row level security;

create or replace function public.member_identity_dry_run()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with default_workspace as (
    select id from public.workspaces where slug = 'coach-insight'
  ),
  pending as (
    select
      ca.id,
      coalesce(ca.captured_username, ca.username) as raw_name,
      public.normalize_member_name(coalesce(ca.captured_username, ca.username)) as normalized_name
    from public.class_attendees ca
    where ca.member_id is null
  ),
  grouped as (
    select normalized_name, min(raw_name) as display_name, count(*)::integer as attendance_count
    from pending
    where normalized_name <> ''
    group by normalized_name
  ),
  candidates as (
    select
      g.*,
      count(m.id)::integer as candidate_count
    from grouped g
    cross join default_workspace w
    left join public.members m
      on m.workspace_id = w.id
     and m.normalized_name = g.normalized_name
     and m.status <> 'merged'
    group by g.normalized_name, g.display_name, g.attendance_count
  ),
  broken_links as (
    select count(*)::integer as count
    from public.class_attendees ca
    left join public.members m on m.id = ca.member_id
    where ca.member_id is not null and m.id is null
  ),
  summary as (
    select jsonb_build_object(
      'create_members', coalesce(sum(case when candidate_count = 0 then 1 else 0 end), 0)::integer,
      'reuse_members', coalesce(sum(case when candidate_count = 1 then 1 else 0 end), 0)::integer,
      'backfill_attendances', coalesce(sum(case when candidate_count <= 1 then attendance_count else 0 end), 0)::integer,
      'skipped', (select count(*) from pending where normalized_name = '')::integer + coalesce(sum(case when candidate_count > 1 then attendance_count else 0 end), 0)::integer,
      'conflicts', coalesce(sum(case when candidate_count > 1 then 1 else 0 end), 0)::integer + (select count from broken_links),
      'potential_duplicate_candidates', 0,
      'conflict_groups', coalesce(jsonb_agg(jsonb_build_object('normalized_name', normalized_name, 'candidate_count', candidate_count)) filter (where candidate_count > 1), '[]'::jsonb)
    ) as result
    from candidates
  )
  select result from summary;
$$;

create or replace function public.apply_member_identity_backfill(p_batch_id uuid default gen_random_uuid())
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  workspace_id_value uuid;
  before_summary jsonb;
  created_members integer := 0;
  created_aliases integer := 0;
  updated_attendances integer := 0;
  result jsonb;
begin
  select id into workspace_id_value from public.workspaces where slug = 'coach-insight';
  if workspace_id_value is null then
    raise exception 'Default Coach Insight workspace is missing';
  end if;

  perform pg_advisory_xact_lock(hashtext('coach-insight-member-identity'));
  before_summary := public.member_identity_dry_run();
  if (before_summary->>'skipped')::integer <> 0 or (before_summary->>'conflicts')::integer <> 0 then
    raise exception 'Member identity backfill blocked: %', before_summary;
  end if;

  with pending_groups as (
    select
      public.normalize_member_name(coalesce(ca.captured_username, ca.username)) as normalized_name,
      (array_agg(coalesce(ca.captured_username, ca.username) order by ca.created_at, ca.id))[1] as display_name
    from public.class_attendees ca
    where ca.member_id is null
    group by public.normalize_member_name(coalesce(ca.captured_username, ca.username))
  )
  insert into public.members (workspace_id, display_name, normalized_name, status)
  select workspace_id_value, pg.display_name, pg.normalized_name, 'active'
  from pending_groups pg
  where pg.normalized_name <> ''
    and not exists (
      select 1 from public.members m
      where m.workspace_id = workspace_id_value
        and m.normalized_name = pg.normalized_name
        and m.status <> 'merged'
    );
  get diagnostics created_members = row_count;

  with aliases_to_create as (
    select distinct
      m.id as member_id,
      coalesce(ca.captured_username, ca.username) as alias,
      public.normalize_member_name(coalesce(ca.captured_username, ca.username)) as normalized_alias
    from public.class_attendees ca
    join public.members m
      on m.workspace_id = workspace_id_value
     and m.normalized_name = public.normalize_member_name(coalesce(ca.captured_username, ca.username))
     and m.status <> 'merged'
    where ca.member_id is null
  )
  insert into public.member_aliases (workspace_id, member_id, alias, normalized_alias, source)
  select workspace_id_value, a.member_id, a.alias, a.normalized_alias, 'identity_backfill'
  from aliases_to_create a
  where not exists (
    select 1 from public.member_aliases ma
    where ma.workspace_id = workspace_id_value
      and ma.member_id = a.member_id
      and ma.normalized_alias = a.normalized_alias
      and ma.valid_to is null
  );
  get diagnostics created_aliases = row_count;

  with unique_names as (
    select normalized_name
    from public.members
    where workspace_id = workspace_id_value and status <> 'merged'
    group by normalized_name
    having count(*) = 1
  ),
  unique_members as (
    select m.normalized_name, m.id as member_id
    from public.members m
    join unique_names u on u.normalized_name = m.normalized_name
    where m.workspace_id = workspace_id_value and m.status <> 'merged'
  )
  update public.class_attendees ca
  set member_id = um.member_id,
      captured_username = coalesce(ca.captured_username, ca.username),
      updated_at = now()
  from unique_members um
  where ca.member_id is null
    and um.normalized_name = public.normalize_member_name(coalesce(ca.captured_username, ca.username));
  get diagnostics updated_attendances = row_count;

  result := jsonb_build_object(
    'batch_id', p_batch_id,
    'created_members', created_members,
    'reused_members', (before_summary->>'reuse_members')::integer,
    'created_aliases', created_aliases,
    'backfilled_attendances', updated_attendances,
    'skipped', 0,
    'conflicts', 0,
    'potential_duplicate_candidates', 0
  );

  insert into public.member_identity_audits (
    batch_id, operation_type, affected_attendance_count, actor, note, metadata
  ) values (
    p_batch_id, 'backfill', updated_attendances, 'system',
    'Idempotent exact-normalized-name member identity backfill', result
  );

  return result;
end;
$$;

create or replace function public.create_class_with_member_identities(p_class jsonb, p_attendees jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  workspace_id_value uuid;
  class_id_value uuid;
  attendee_count integer;
  normalized_count integer;
  ambiguous_count integer;
begin
  select id into workspace_id_value from public.workspaces where slug = 'coach-insight';
  if workspace_id_value is null then raise exception 'Default Coach Insight workspace is missing'; end if;
  if jsonb_typeof(p_attendees) <> 'array' or jsonb_array_length(p_attendees) = 0 then raise exception 'At least one attendee is required'; end if;

  select count(*), count(distinct public.normalize_member_name(item->>'username'))
  into attendee_count, normalized_count
  from jsonb_array_elements(p_attendees) item;
  if attendee_count <> normalized_count then raise exception 'The class contains duplicate normalized member names'; end if;
  if exists (select 1 from jsonb_array_elements(p_attendees) item where public.normalize_member_name(item->>'username') = '') then raise exception 'Member name cannot be empty'; end if;

  perform pg_advisory_xact_lock(hashtext('coach-insight-member-identity'));

  select count(*) into ambiguous_count
  from (
    select input_names.normalized_name
    from (
      select public.normalize_member_name(item->>'username') as normalized_name
      from jsonb_array_elements(p_attendees) item
    ) input_names
    join public.members m
      on m.workspace_id = workspace_id_value
     and m.normalized_name = input_names.normalized_name
     and m.status <> 'merged'
    group by input_names.normalized_name
    having count(m.id) > 1
  ) conflict_groups;
  if ambiguous_count > 0 then raise exception 'Ambiguous member identity requires manual review'; end if;

  with input_names as (
    select
      item->>'username' as display_name,
      public.normalize_member_name(item->>'username') as normalized_name,
      row_number() over () as position
    from jsonb_array_elements(p_attendees) item
  )
  insert into public.members (workspace_id, display_name, normalized_name, status)
  select workspace_id_value, i.display_name, i.normalized_name, 'active'
  from input_names i
  where not exists (
    select 1 from public.members m
    where m.workspace_id = workspace_id_value
      and m.normalized_name = i.normalized_name
      and m.status <> 'merged'
  );

  with input_aliases as (
    select distinct
      item->>'username' as alias,
      public.normalize_member_name(item->>'username') as normalized_alias
    from jsonb_array_elements(p_attendees) item
  )
  insert into public.member_aliases (workspace_id, member_id, alias, normalized_alias, source)
  select workspace_id_value, m.id, i.alias, i.normalized_alias, 'class_confirmation'
  from input_aliases i
  join public.members m
    on m.workspace_id = workspace_id_value
   and m.normalized_name = i.normalized_alias
   and m.status <> 'merged'
  where not exists (
    select 1 from public.member_aliases ma
    where ma.workspace_id = workspace_id_value
      and ma.member_id = m.id
      and ma.normalized_alias = i.normalized_alias
      and ma.valid_to is null
  );

  insert into public.classes (
    workspace_id, course_name, class_time, store_name, coach_name,
    source_image_url, image_hash, raw_ocr_text
  ) values (
    workspace_id_value,
    p_class->>'course_name',
    (p_class->>'class_time')::timestamptz,
    coalesce(p_class->>'store_name', ''),
    coalesce(p_class->>'coach_name', ''),
    p_class->>'source_image_url',
    p_class->>'image_hash',
    p_class->>'raw_ocr_text'
  ) returning id into class_id_value;

  insert into public.class_attendees (
    class_id, member_id, username, captured_username, checked_in, attendance_status
  )
  select
    class_id_value,
    m.id,
    item->>'username',
    item->>'username',
    coalesce((item->>'checked_in')::boolean, false),
    case when coalesce((item->>'checked_in')::boolean, false) then 'checked_in' else 'booked' end
  from jsonb_array_elements(p_attendees) item
  join public.members m
    on m.workspace_id = workspace_id_value
   and m.normalized_name = public.normalize_member_name(item->>'username')
   and m.status <> 'merged';

  get diagnostics attendee_count = row_count;
  if attendee_count <> jsonb_array_length(p_attendees) then raise exception 'Failed to resolve every member identity'; end if;
  return class_id_value;
end;
$$;

commit;
