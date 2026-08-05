import { statisticsRepository } from "@/repositories/statistics.repository";
import { memberIdentityKey } from "@/lib/member-identity";
import type { MonthlyStatistics, StatisticsRankingItem } from "@/types";

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export const statisticsService = {
  resolveMonth(value?: string | null, now = new Date()): string {
    if (value && MONTH_PATTERN.test(value)) return value;
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
    }).format(now);
  },

  shiftMonth(month: string, offset: number): string {
    const [year, oneBasedMonth] = month.split("-").map(Number);
    const shifted = new Date(Date.UTC(year, oneBasedMonth - 1 + offset, 1));
    return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
  },

  async getMonthlyStatistics(monthInput?: string | null): Promise<MonthlyStatistics> {
    const month = this.resolveMonth(monthInput);
    const [year, oneBasedMonth] = month.split("-").map(Number);
    const nextMonth = this.shiftMonth(month, 1);
    const classes = await statisticsRepository.findClassesForPeriod({
      start: `${month}-01T00:00:00+08:00`,
      end: `${nextMonth}-01T00:00:00+08:00`,
    });

    let checkedInCount = 0;
    let notCheckedInCount = 0;
    const activeMembers = new Set<string>();
    const coaches = new Map<string, number>();
    const courses = new Map<string, number>();
    const members = new Map<string, number>();

    for (const classItem of classes) {
      increment(coaches, cleanLabel(classItem.coach_name, "未标注教练"));
      increment(courses, cleanLabel(classItem.course_name, "未命名课程"));

      for (const attendee of classItem.attendees) {
        const label = (attendee.member_display_name ?? attendee.username).trim();
        const identity = memberIdentityKey({ member_id: attendee.member_id, captured_username: attendee.username });
        if (label) activeMembers.add(identity);
        if (attendee.checked_in) {
          checkedInCount += 1;
          if (label) incrementIdentity(members, identity, label);
        } else {
          notCheckedInCount += 1;
        }
      }
    }

    const validAttendanceCount = checkedInCount + notCheckedInCount;

    return {
      month,
      month_label: `${year} 年 ${oneBasedMonth} 月`,
      summary: {
        class_count: classes.length,
        checked_in_count: checkedInCount,
        average_checked_in: classes.length ? checkedInCount / classes.length : 0,
        active_member_count: activeMembers.size,
        not_checked_in_count: notCheckedInCount,
        attendance_rate: validAttendanceCount ? checkedInCount / validAttendanceCount : 0,
      },
      recent_classes: classes.slice(0, 10).map((classItem) => ({
        id: classItem.id,
        course_name: classItem.course_name,
        class_time: classItem.class_time,
        store_name: classItem.store_name,
        coach_name: classItem.coach_name,
        checked_in_count: classItem.attendees.filter((attendee) => attendee.checked_in).length,
      })),
      coach_ranking: toRanking(coaches, 10),
      course_ranking: toRanking(courses, 10),
      member_ranking: toRanking(members, 10),
    };
  },
};

function increment(target: Map<string, number>, label: string) {
  target.set(label, (target.get(label) ?? 0) + 1);
}

function incrementIdentity(target: Map<string, number>, identity: string, label: string) {
  const key = `${identity}\u0000${label}`;
  target.set(key, (target.get(key) ?? 0) + 1);
}

function cleanLabel(value: string, fallback: string) {
  return value.trim() || fallback;
}

function toRanking(values: Map<string, number>, limit: number): StatisticsRankingItem[] {
  return [...values.entries()]
    .map(([key, count]) => ({ label: key.includes("\u0000") ? key.split("\u0000")[1] : key, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "zh-CN"))
    .slice(0, limit);
}
