import { createAdminClient } from "@/repositories/supabase/client";
import type { MemberIdentityDiagnostics, PotentialMemberDuplicate } from "@/types";

export const memberIdentityRepository = {
  async diagnostics(): Promise<MemberIdentityDiagnostics> {
    const supabase = createAdminClient();
    const [workspace, workspaces, members, aliases, linked, unlinked, dryRun, audit] = await Promise.all([
      supabase.from("workspaces").select("id").eq("slug", "coach-insight").maybeSingle(),
      supabase.from("workspaces").select("id", { count: "exact", head: true }),
      supabase.from("members").select("id", { count: "exact", head: true }),
      supabase.from("member_aliases").select("id", { count: "exact", head: true }).is("valid_to", null),
      supabase.from("class_attendees").select("id", { count: "exact", head: true }).not("member_id", "is", null),
      supabase.from("class_attendees").select("id", { count: "exact", head: true }).is("member_id", null),
      supabase.rpc("member_identity_dry_run"),
      supabase.from("member_identity_audits").select("created_at, operation_type, metadata").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    const failure = [workspace, workspaces, members, aliases, linked, unlinked, dryRun, audit].find((result) => result.error);
    if (failure?.error) throw failure.error;
    return {
      workspace_count: workspaces.count ?? 0,
      workspace_id: workspace.data?.id ?? null,
      member_count: members.count ?? 0,
      alias_count: aliases.count ?? 0,
      linked_attendance_count: linked.count ?? 0,
      unlinked_attendance_count: unlinked.count ?? 0,
      attendance_count: (linked.count ?? 0) + (unlinked.count ?? 0),
      legacy_fallback_count: unlinked.count ?? 0,
      dry_run: (dryRun.data ?? {}) as Record<string, unknown>,
      latest_audit: audit.data as MemberIdentityDiagnostics["latest_audit"],
    };
  },

  async potentialDuplicates(): Promise<PotentialMemberDuplicate[]> {
    const { data, error } = await createAdminClient().from("members").select("id, normalized_name").neq("status", "merged").limit(2000);
    if (error) throw error;
    const groups = new Map<string, string[]>();
    for (const member of data ?? []) groups.set(member.normalized_name, [...(groups.get(member.normalized_name) ?? []), member.id]);
    return [...groups.entries()].filter(([, ids]) => ids.length > 1).map(([normalized_name, member_ids]) => ({ normalized_name, member_ids, reason: "same_normalized_name" }));
  },
};
