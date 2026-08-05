# Coach Insight v0.4.0

## Member Identity Foundation

- Introduces stable `members.id` UUID identity in the default `coach-insight` workspace.
- Preserves captured nicknames through `member_aliases` and `captured_username`.
- Backfills 22 historical attendance rows to 22 members and 22 active aliases.
- Saves new classes, members, aliases and attendance links in one atomic PostgreSQL RPC.
- Updates Member CRM, monthly Statistics, legacy Stats and CSV aggregation to prefer `member_id`.
- Adds a development-only `/dev/member-identity` diagnostics page.
- Adds conservative duplicate detection and a disabled-by-default `MemberMergeService` contract.
- Adds Node tests for normalization, identity isolation, backfill safety, duplicate rejection and UUID aggregate regression.

## Production verification

Dry-run: 22 members to create, 0 to reuse, 22 attendance rows to link, 0 skips,
0 conflicts. Backfill: 22 members, 22 aliases and 22 links created. Post-check:
1 class, 22 attendance rows, 21 checked in, 1 not checked in, no broken member links
and no attendance-status mismatches. Member and Statistics pages retain the verified
21/1 totals and 95.5% attendance rate.

## Migrations

- `202608050001_member_identity_foundation.sql`
- `202608050002_fix_member_identity_backfill_uuid.sql`

The second migration replaces an unsupported UUID aggregate with a unique-group
join. UUID values are not aggregated or text-sorted to select identity.

## Known limitations

- Similar nicknames are never merged automatically; merging requires future manual approval and audited rollback support.
- Normalized-name fallback remains only for unlinked legacy imports and has no member-detail route.
- Workspace selection is fixed to the default workspace until authentication provides tenant context.
- The production diagnostics route returns 404 by design.
