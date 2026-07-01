import { createAdminClient } from "@/repositories/supabase/client";
import type { MemberRepository } from "@/repositories/contracts";
import type { MemberAttendanceHistory } from "@/types";

type MemberHistoryRow = {
  username: string;
  classes: {
    id: string;
    course_name: string;
    class_time: string;
    store_name: string;
    coach_name: string;
  } | Array<{
    id: string;
    course_name: string;
    class_time: string;
    store_name: string;
    coach_name: string;
  }>;
};

export const memberRepository = {
  async findCheckedInHistory(username?: string, exact = false): Promise<Array<MemberAttendanceHistory & { username: string }>> {
    let query = createAdminClient()
      .from("class_attendees")
      .select("username, classes!inner(id, course_name, class_time, store_name, coach_name)")
      .eq("checked_in", true);
    if (username?.trim()) query = exact ? query.eq("username", username.trim()) : query.ilike("username", `%${username.trim()}%`);
    const { data, error } = await query;
    if (error) throw error;
    return ((data ?? []) as unknown as MemberHistoryRow[]).flatMap((row) => {
      const classRow = Array.isArray(row.classes) ? row.classes[0] : row.classes;
      return classRow ? [{
        username: row.username,
        class_id: classRow.id,
        course_name: classRow.course_name,
        class_time: classRow.class_time,
        store_name: classRow.store_name,
        coach_name: classRow.coach_name,
      }] : [];
    });
  },
} satisfies MemberRepository;
