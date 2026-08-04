import type { ISODateTime, UUID } from "@/types/domain";

export type MemberAttendanceStatusFilter = "all" | "checked_in" | "not_checked_in";
export type MemberSortKey = "total_checkins" | "month_checkins" | "recent_checkin" | "attendance_rate" | "name";
export type SortOrder = "asc" | "desc";

export type MemberAttendanceFact = {
  attendance_id: UUID;
  member_id: UUID | null;
  username: string;
  checked_in: boolean;
  class_id: UUID;
  course_name: string;
  class_time: ISODateTime;
  store_name: string;
  coach_name: string;
};

export type MemberAttendanceHistory = {
  attendance_id: UUID;
  class_id: UUID;
  course_name: string;
  class_time: ISODateTime;
  store_name: string;
  coach_name: string;
  checked_in: boolean;
};

export type MemberListItem = {
  id: UUID;
  identity_source: "member" | "legacy_attendance";
  username: string;
  total_classes: number;
  total_check_ins: number;
  total_not_checked_in: number;
  attendance_rate: number;
  latest_class_time: ISODateTime;
  latest_class_name: string;
  latest_check_in_time: ISODateTime | null;
  month_check_ins: number;
  last_30_days_check_ins: number;
};

export type MemberListQuery = {
  q?: string | null;
  sort?: string | null;
  order?: string | null;
  page?: string | number | null;
};

export type MemberListResult = {
  items: MemberListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  query: string;
  sort: MemberSortKey;
  order: SortOrder;
};

export type MemberMonthlyTrend = {
  month: string;
  month_label: string;
  total_classes: number;
  checked_in_count: number;
  not_checked_in_count: number;
  attendance_rate: number;
};

export type MemberDetail = {
  id: UUID;
  identity_source: "member" | "legacy_attendance";
  username: string;
  total_classes: number;
  total_check_ins: number;
  total_not_checked_in: number;
  attendance_rate: number;
  month_check_ins: number;
  last_30_days_check_ins: number;
  last_90_days_check_ins: number;
  first_seen_at: ISODateTime;
  last_seen_at: ISODateTime;
  trend: MemberMonthlyTrend[];
  attendance_history: MemberAttendanceHistory[];
  history_total: number;
  history_page: number;
  history_page_size: number;
  history_total_pages: number;
  status: MemberAttendanceStatusFilter;
};

export type MemberDetailQuery = {
  status?: string | null;
  page?: string | number | null;
};

// Reserved contract for a later, explicitly approved identity-management sprint.
// No merge or data mutation is performed by the current Member CRM.
export type MergeMembersInput = { source_member_id: UUID; target_member_id: UUID };
export interface MemberMergeService { merge(input: MergeMembersInput): Promise<void>; }
