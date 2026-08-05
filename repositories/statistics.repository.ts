import type { StatisticsRepository } from "@/repositories/contracts";
import { createAdminClient } from "@/repositories/supabase/client";
import type { MonthlyStatisticsClassFact } from "@/types";

type StatisticsClassRow = {
  id: string;
  course_name: string;
  class_time: string;
  store_name: string;
  coach_name: string;
  class_attendees: Array<{ member_id: string | null; username: string; checked_in: boolean; members: null | { display_name: string } | Array<{ display_name: string }> }>;
};

export const statisticsRepository = {
  async findClassesForPeriod(input): Promise<MonthlyStatisticsClassFact[]> {
    const { data, error } = await createAdminClient()
      .from("classes")
      .select("id, course_name, class_time, store_name, coach_name, class_attendees(member_id, username, checked_in, members(display_name))")
      .gte("class_time", input.start)
      .lt("class_time", input.end)
      .is("deleted_at", null)
      .order("class_time", { ascending: false })
      .limit(500);

    if (error) throw error;

    return ((data ?? []) as StatisticsClassRow[]).map((row) => ({
      id: row.id,
      course_name: row.course_name,
      class_time: row.class_time,
      store_name: row.store_name,
      coach_name: row.coach_name,
      attendees: (row.class_attendees ?? []).map((attendee) => ({
        member_id: attendee.member_id,
        username: attendee.username,
        member_display_name: (Array.isArray(attendee.members) ? attendee.members[0] : attendee.members)?.display_name ?? null,
        checked_in: attendee.checked_in,
      })),
    }));
  },
} satisfies StatisticsRepository;
