import { attendanceRepository } from "@/repositories/attendance.repository";
import { getDateRange } from "@/lib/filters";
import type { StatRow, StatsFilters, StatsResult } from "@/types";

export const statsService = {
  async getStats(filters: StatsFilters): Promise<StatsResult> {
    const range = getDateRange(filters.month, filters.quarter);
    const facts = await attendanceRepository.findFacts({ start: range?.start, end: range?.end, username: filters.username?.trim() || undefined });
    const grouped = new Map<string, StatRow>();
    let totalCheckedIn = 0; let excludedCount = 0;
    for (const fact of facts) {
      if (!fact.checked_in) { excludedCount += 1; continue; }
      totalCheckedIn += 1;
      const previous = grouped.get(fact.username);
      grouped.set(fact.username, { username: fact.username, class_count: (previous?.class_count ?? 0) + 1, last_class_time: !previous || fact.class_time > previous.last_class_time ? fact.class_time : previous.last_class_time });
    }
    return { rows: [...grouped.values()].sort((a, b) => b.class_count - a.class_count || a.username.localeCompare(b.username, "zh-CN")), summary: { total_checked_in: totalCheckedIn, excluded_count: excludedCount } };
  },
};
