import type { StatisticsRepository } from "@/repositories/contracts";
import { createAdminClient } from "@/repositories/supabase/client";
import type { MonthlyStatisticsClassFact } from "@/types";

type StatisticsClassRow = {
  id: string;
  course_name: string;
  class_time: string;
  store_name: string;
  coach_name: string;
  class_attendees: Array<{ username: string; checked_in: boolean }>;
};

export const statisticsRepository = {
  async findClassesForPeriod(input): Promise<MonthlyStatisticsClassFact[]> {
    const { data, error } = await createAdminClient()
      .from("classes")
      .select("id, course_name, class_time, store_name, coach_name, class_attendees(username, checked_in)")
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
      attendees: row.class_attendees ?? [],
    }));
  },
} satisfies StatisticsRepository;
