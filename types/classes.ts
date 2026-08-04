import type { ISODateTime, UUID } from "@/types/domain";

export type LegacyAttendeeInput = { username: string; checked_in: boolean };
export type CreateClassInput = {
  course_name: string;
  class_time: ISODateTime;
  store_name: string;
  coach_name: string;
  source_image_url: string;
  image_hash: string;
  raw_ocr_text: string;
  attendees: LegacyAttendeeInput[];
};
export type ClassListItem = { id: UUID; course_name: string; class_time: ISODateTime; store_name: string; coach_name: string; attendee_count: number };
export type ClassAttendeeView = { id: UUID; member_id: UUID | null; username: string; checked_in: boolean };
export type ClassDetail = { id: UUID; course_name: string; class_time: ISODateTime; store_name: string; coach_name: string; class_attendees: ClassAttendeeView[] };
export type AttendanceStatusUpdate = { attendee_id: UUID; checked_in: boolean };
export type AttendanceRecordUpdate = ClassAttendeeView & { class_id: UUID };
