import { createAdminClient } from "@/repositories/supabase/client";
import type { MemberRepository } from "@/repositories/contracts";
import type { MemberAttendanceFact } from "@/types";

type MemberFactRow = {
  id: string;
  member_id: string | null;
  username: string;
  checked_in: boolean;
  classes: {
    id: string;
    course_name: string;
    class_time: string;
    store_name: string;
    coach_name: string;
    deleted_at: string | null;
  } | Array<{
    id: string;
    course_name: string;
    class_time: string;
    store_name: string;
    coach_name: string;
    deleted_at: string | null;
  }>;
};

export const memberRepository = {
  async findAttendanceFacts(): Promise<MemberAttendanceFact[]> {
    const { data, error } = await createAdminClient()
      .from("class_attendees")
      .select("id, member_id, username, checked_in, classes!inner(id, course_name, class_time, store_name, coach_name, deleted_at)")
      .is("classes.deleted_at", null)
      .limit(2000);

    if (error) throw error;

    return ((data ?? []) as unknown as MemberFactRow[]).flatMap((row) => {
      const classRow = Array.isArray(row.classes) ? row.classes[0] : row.classes;
      if (!classRow || classRow.deleted_at) return [];
      return [{
        attendance_id: row.id,
        member_id: row.member_id,
        username: row.username,
        checked_in: row.checked_in,
        class_id: classRow.id,
        course_name: classRow.course_name,
        class_time: classRow.class_time,
        store_name: classRow.store_name,
        coach_name: classRow.coach_name,
      }];
    });
  },
} satisfies MemberRepository;
