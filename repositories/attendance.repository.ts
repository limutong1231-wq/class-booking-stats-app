import { createAdminClient } from "@/repositories/supabase/client";
import type { AttendanceFact } from "@/types";
import type { AttendanceRepository } from "@/repositories/contracts";

type JoinedRow = { member_id: string | null; username: string; checked_in: boolean; members: null | { display_name: string } | Array<{ display_name: string }>; classes: { class_time: string } | { class_time: string }[] };
export const attendanceRepository = {
  async findFacts(input: { start?: string; end?: string; username?: string }): Promise<AttendanceFact[]> {
    let query = createAdminClient().from("class_attendees").select("member_id, username, checked_in, members(display_name), classes!inner(class_time)");
    if (input.start) query = query.gte("classes.class_time", input.start);
    if (input.end) query = query.lt("classes.class_time", input.end);
    const { data, error } = await query;
    if (error) throw error;
    return ((data ?? []) as unknown as JoinedRow[]).flatMap((row) => { const relation = Array.isArray(row.classes) ? row.classes[0] : row.classes; const member = Array.isArray(row.members) ? row.members[0] : row.members; return relation ? [{ member_id: row.member_id, username: row.username, member_display_name: member?.display_name ?? null, checked_in: row.checked_in, class_time: relation.class_time }] : []; });
  },
} satisfies AttendanceRepository;
