export type UUID = string;
export type ISODateTime = string;

export type Gym = { id: UUID; name: string; timezone: string; created_at: ISODateTime; updated_at: ISODateTime };
export type Coach = { id: UUID; gym_id: UUID | null; display_name: string; is_active: boolean };
export type Member = { id: UUID; gym_id: UUID; display_name: string; normalized_name: string; status: "active" | "inactive" | "merged" };
export type Course = { id: UUID; gym_id: UUID; name: string; is_active: boolean };
export type ClassSession = { id: UUID; gym_id: UUID; course_id: UUID | null; starts_at: ISODateTime; status: "draft" | "confirmed" | "cancelled" };
export type DomainAttendanceStatus = "checked_in" | "booked" | "absent" | "cancelled" | "unknown";
export type Attendance = { id: UUID; class_session_id: UUID; member_id: UUID | null; captured_username: string; status: DomainAttendanceStatus };
export type Upload = { id: UUID; gym_id: UUID; bucket_name: string; object_path: string; file_hash: string; status: "uploaded" | "processing" | "confirmed" | "failed" };
export type VisionJob = { id: UUID; upload_id: UUID; provider: "mock" | "openai"; schema_version: string; status: "queued" | "processing" | "succeeded" | "failed" };
