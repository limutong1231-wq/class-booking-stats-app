import { z } from "zod";

export const attendanceStatusSchema = z.enum(["checked_in", "reserved", "absent", "unknown"]);
export const visionExtractionSchema = z.object({
  course_name: z.string(),
  class_datetime: z.string(),
  studio_name: z.string(),
  instructor_name: z.string(),
  members: z.array(z.object({ name: z.string().min(1), status: attendanceStatusSchema }).strict()),
}).strict();
export type VisionExtraction = z.infer<typeof visionExtractionSchema>;
export type VisionConfirmationDraft = VisionExtraction;
export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;
export type VisionProviderName = "mock" | "openai";
