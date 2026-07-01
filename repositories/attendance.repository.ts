import { createAdminClient } from "@/repositories/supabase/client";
import type { AttendanceFact } from "@/types";
import type { AttendanceRepository } from "@/repositories/contracts";

type JoinedRow = { username: string; checked_in: boolean; classes: { class_time: string } | { class_time: string }[] };
export const attendanceRepository = {
  async findFacts(input: { start?: string; end?: string; username?: string }): Promise<AttendanceFact[]> {
    let query = createAdminClient().from("class_attendees").select("username, checked_in, classes!inner(class_time)");
    if (input.start) query = query.gte("classes.class_time", input.start);
    if (input.end) query = query.lt("classes.class_time", input.end);
    if (input.username) query = query.ilike("username", `%${input.username}%`);
    const { data, error } = await query;
    if (error) throw error;
    return ((data ?? []) as unknown as JoinedRow[]).flatMap((row) => { const relation = Array.isArray(row.classes) ? row.classes[0] : row.classes; return relation ? [{ username: row.username, checked_in: row.checked_in, class_time: relation.class_time }] : []; });
  },
} satisfies AttendanceRepository;
