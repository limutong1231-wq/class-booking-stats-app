import type { AttendanceFact, AttendanceRecordUpdate, ClassDetail, ClassListItem, CreateClassInput, MemberAttendanceHistory, MonthlyStatisticsClassFact, ScreenshotUpload, ScreenshotUploadStatus } from "@/types";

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
export interface UploadRepository {
  storeImage(input: { bucket: string; path: string; bytes: Buffer; contentType: string }): Promise<string>;
  deleteImage(bucket: string, path: string): Promise<void>;
  createRecord(input: { image_url: string; uploaded_at: string; upload_status: ScreenshotUploadStatus }): Promise<ScreenshotUpload>;
  updateRecordStatus(id: string, status: ScreenshotUploadStatus): Promise<void>;
  getRecordById(id: string): Promise<ScreenshotUpload | null>;
}
export interface MemberRepository { findCheckedInHistory(username?: string, exact?: boolean): Promise<Array<MemberAttendanceHistory & { username: string }>>; }
export interface StatisticsRepository {
  findClassesForPeriod(input: { start: string; end: string }): Promise<MonthlyStatisticsClassFact[]>;
}
