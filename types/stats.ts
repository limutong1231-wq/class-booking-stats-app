import type { ISODateTime } from "@/types/domain";

export type StatRow = { username: string; class_count: number; last_class_time: ISODateTime };
export type StatsSummary = { total_checked_in: number; excluded_count: number };
export type StatsResult = { rows: StatRow[]; summary: StatsSummary };
export type AttendanceFact = { username: string; checked_in: boolean; class_time: ISODateTime };
export type StatsFilters = { month?: string | null; quarter?: string | null; username?: string | null };
