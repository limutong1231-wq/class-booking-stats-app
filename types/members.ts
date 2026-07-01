import type { ISODateTime } from "@/types/domain";

export type MemberAttendanceHistory = {
  class_id: string;
  course_name: string;
  class_time: ISODateTime;
  store_name: string;
  coach_name: string;
};

export type MemberListItem = {
  username: string;
  month_check_ins: number;
  total_check_ins: number;
};

export type MemberDetail = {
  username: string;
  month_check_ins: number;
  total_check_ins: number;
  recent_classes: MemberAttendanceHistory[];
  attendance_history: MemberAttendanceHistory[];
};
