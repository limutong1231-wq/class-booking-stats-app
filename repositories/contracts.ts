import type { AttendanceFact, AttendanceRecordUpdate, ClassDetail, ClassListItem, CreateClassInput, MemberAttendanceHistory } from "@/types";

export interface ClassRepository {
  isConfigured(): boolean;
  healthCheck(): Promise<boolean>;
  findIdByImageHash(imageHash: string): Promise<string | undefined>;
  list(): Promise<ClassListItem[]>;
  getById(id: string): Promise<ClassDetail | null>;
  create(input: CreateClassInput): Promise<string>;
  updateAttendance(records: AttendanceRecordUpdate[]): Promise<void>;
  delete(id: string): Promise<void>;
}
export interface AttendanceRepository { findFacts(input: { start?: string; end?: string; username?: string }): Promise<AttendanceFact[]>; }
export interface UploadRepository { storeImage(input: { bucket: string; path: string; bytes: Buffer; contentType: string }): Promise<string>; }
export interface MemberRepository { findCheckedInHistory(username?: string, exact?: boolean): Promise<Array<MemberAttendanceHistory & { username: string }>>; }
