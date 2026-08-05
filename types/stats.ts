import type { ISODateTime } from "@/types/domain";

export type StatRow = { username: string; class_count: number; last_class_time: ISODateTime };
export type StatsSummary = { total_checked_in: number; excluded_count: number };
export type StatsResult = { rows: StatRow[]; summary: StatsSummary };
export type AttendanceFact = { member_id: string | null; username: string; member_display_name: string | null; checked_in: boolean; class_time: ISODateTime };
export type StatsFilters = { month?: string | null; quarter?: string | null; username?: string | null };

export type MonthlyStatisticsAttendeeFact = {
  member_id: string | null;
  username: string;
  member_display_name: string | null;
  checked_in: boolean;
};

export type MonthlyStatisticsClassFact = {
  id: string;
  course_name: string;
  class_time: ISODateTime;
  store_name: string;
  coach_name: string;
  attendees: MonthlyStatisticsAttendeeFact[];
};

export type StatisticsRankingItem = {
  label: string;
  count: number;
};

export type RecentStatisticsClass = {
  id: string;
  course_name: string;
  class_time: ISODateTime;
  store_name: string;
  coach_name: string;
  checked_in_count: number;
};

export type MonthlyStatistics = {
  month: string;
  month_label: string;
  summary: {
    class_count: number;
    checked_in_count: number;
    average_checked_in: number;
    active_member_count: number;
    not_checked_in_count: number;
    attendance_rate: number;
  };
  recent_classes: RecentStatisticsClass[];
  coach_ranking: StatisticsRankingItem[];
  course_ranking: StatisticsRankingItem[];
  member_ranking: StatisticsRankingItem[];
};
