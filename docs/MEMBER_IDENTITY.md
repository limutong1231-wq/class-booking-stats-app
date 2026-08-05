# Member Identity Foundation

## Identity rule

Sprint 4 uses `members.id` as the stable identity and keeps the screenshot nickname in
`class_attendees.captured_username`. Matching is intentionally conservative and scoped
to the `coach-insight` workspace: Unicode NFKC, trim, collapse whitespace and
case-insensitive English comparison. Emoji and punctuation remain significant, so
`Lucy`, `Lucy.` and `Lucy璐` are three identities.

`class_attendees.username` remains unchanged for compatibility. New writes set both
`member_id` and `captured_username` inside the same database transaction. Reads group
by `member_id`; only unlinked historical rows use the temporary normalized-name
fallback, and those rows never also enter the stable path.

## Migration and operations

Migration: `supabase/migrations/202608050001_member_identity_foundation.sql`.

It idempotently creates the default workspace, assigns only classes whose workspace is
null, adds supporting indexes and the lightweight `member_identity_audits` table, then
installs three functions:

- `member_identity_dry_run()` — read-only counts and conflict details.
- `apply_member_identity_backfill(batch_uuid)` — advisory-locked, atomic, null-only backfill.
- `create_class_with_member_identities(class_json, attendees_json)` — atomic class/member/alias/attendance save.

Production application result (2026-08-05): dry-run reported 22 creates, 0
reuses, 22 attendance links, 0 skips and 0 conflicts. Backfill created 22
members and 22 aliases and linked all 22 attendance rows. The original function
used an unsupported UUID aggregate. `202608050002_fix_member_identity_backfill_uuid.sql`
replaced it by first selecting `count(*) = 1` normalized-name groups and then
joining the single member directly; UUID values are neither aggregated nor sorted.

Always run dry-run first. Backfill is allowed only when skipped and conflicts are zero.
The backfill never overwrites a non-null `member_id`, never overwrites a non-null
`captured_username`, and can be repeated without duplicating members or active aliases.

## Merge safety contract

`MemberMergeService` exposes candidate discovery and preview contracts, but
`mergeMembers()` is deliberately disabled. A future merge implementation must require an
explicit operator, reason and target member; write an audit record containing all moved
attendance and alias IDs; mark the source as merged; and support rollback by restoring
those recorded IDs. Sprint 4 does not automatically merge similar names.

## Diagnostics

`/dev/member-identity` shows counts, the current dry-run and latest audit in development.
Production calls `notFound()` and exposes no connection details or mutation controls.

## Residual risks

- Two nicknames belonging to the same real person remain separate until manually reviewed.
- Legacy fallback remains for future imports that omit `member_id`; diagnostics reports it.
- Multi-workspace selection is currently fixed to the default workspace until auth/tenant context exists.

## Apply and rollback

Apply `202608050001_member_identity_foundation.sql`, inspect
`member_identity_dry_run()`, and then apply
`202608050002_fix_member_identity_backfill_uuid.sql` before invoking backfill.
The audit row records the batch UUID and affected count.

Rollback is intentionally manual: stop writes, identify the exact audit batch,
verify its 22 linked rows, set `member_id` to null only on those reviewed rows,
then remove only aliases and members created by that batch after proving they have
no other attendance references. Do not roll back by dropping identity tables or
replaying the full architecture migration. Production has not required rollback.
