export type IdentityMember = {
  id: string;
  workspace_id: string;
  normalized_name: string;
  status?: "active" | "inactive" | "merged";
};

export type IdentityAttendance = {
  id: string;
  username: string;
  captured_username?: string | null;
  member_id?: string | null;
};

export type MemberIdentityPlan = {
  normalized_name: string;
  display_name: string;
  raw_names: string[];
  action: "create" | "reuse" | "conflict";
  member_id: string | null;
};

export type MemberIdentityBackfillPlan = {
  groups: MemberIdentityPlan[];
  attendance_updates: Array<{ attendance_id: string; member_id: string }>;
  pending_member_names: string[];
  skipped_attendance_ids: string[];
  conflicts: MemberIdentityPlan[];
};

/**
 * Conservative identity normalization shared by writes and audit tooling.
 * It deliberately preserves emoji and punctuation and performs no fuzzy matching.
 */
export function normalizeMemberName(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("en-US");
}

export function planMemberIdentities(
  workspaceId: string,
  rawNames: string[],
  existingMembers: IdentityMember[],
): MemberIdentityPlan[] {
  const grouped = new Map<string, string[]>();
  for (const rawName of rawNames) {
    const normalized = normalizeMemberName(rawName);
    if (!normalized) continue;
    const names = grouped.get(normalized) ?? [];
    if (!names.includes(rawName)) names.push(rawName);
    grouped.set(normalized, names);
  }

  return [...grouped.entries()].map(([normalizedName, names]) => {
    const candidates = existingMembers.filter((member) =>
      member.workspace_id === workspaceId &&
      member.normalized_name === normalizedName &&
      member.status !== "merged",
    );
    return {
      normalized_name: normalizedName,
      display_name: names[0],
      raw_names: names,
      action: candidates.length === 0 ? "create" : candidates.length === 1 ? "reuse" : "conflict",
      member_id: candidates.length === 1 ? candidates[0].id : null,
    };
  });
}

export function planMemberIdentityBackfill(
  workspaceId: string,
  attendances: IdentityAttendance[],
  existingMembers: IdentityMember[],
): MemberIdentityBackfillPlan {
  const pending = attendances.filter((attendance) => !attendance.member_id);
  const groups = planMemberIdentities(
    workspaceId,
    pending.map((attendance) => attendance.captured_username || attendance.username),
    existingMembers,
  );
  const groupByName = new Map(groups.map((group) => [group.normalized_name, group]));
  const attendanceUpdates: Array<{ attendance_id: string; member_id: string }> = [];
  const skippedAttendanceIds: string[] = [];

  for (const attendance of pending) {
    const normalizedName = normalizeMemberName(attendance.captured_username || attendance.username);
    const group = groupByName.get(normalizedName);
    if (!group || group.action !== "reuse" || !group.member_id) {
      skippedAttendanceIds.push(attendance.id);
      continue;
    }
    attendanceUpdates.push({ attendance_id: attendance.id, member_id: group.member_id });
  }

  return {
    groups,
    attendance_updates: attendanceUpdates,
    pending_member_names: groups.filter((group) => group.action === "create").map((group) => group.display_name),
    skipped_attendance_ids: skippedAttendanceIds,
    conflicts: groups.filter((group) => group.action === "conflict"),
  };
}

export function memberIdentityKey(input: { member_id?: string | null; username?: string; captured_username?: string | null }) {
  return input.member_id ? `member:${input.member_id}` : `legacy:${normalizeMemberName(input.captured_username || input.username || "")}`;
}

export function assertNoDuplicateMemberNames(rawNames: string[]) {
  const seen = new Map<string, string>();
  for (const rawName of rawNames) {
    const normalized = normalizeMemberName(rawName);
    if (!normalized) throw new Error("会员昵称不能为空");
    const previous = seen.get(normalized);
    if (previous !== undefined) throw new Error(`同一课程包含重复会员昵称：${previous} / ${rawName}`);
    seen.set(normalized, rawName);
  }
}
