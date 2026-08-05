begin;

-- PostgreSQL does not provide the UUID-valued aggregate previously used here. Resolve only groups proven to contain
-- exactly one active member, then join that member directly without ordering UUIDs.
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

commit;
