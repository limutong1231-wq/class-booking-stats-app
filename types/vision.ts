import { z } from "zod";

export const VISION_SCHEMA_VERSION = "1.0" as const;
export const attendanceStatusSchema = z.enum(["checked_in", "booked", "absent", "cancelled", "unknown"]);
const confidenceSchema = z.number().min(0).max(1);
export const visionExtractionSchema = z.object({
  schema_version: z.literal(VISION_SCHEMA_VERSION),
  course_name: z.string(), class_time: z.string(), store_name: z.string(), coach_name: z.string(),
  attendees: z.array(z.object({ username: z.string().min(1), attendance_status: attendanceStatusSchema })),
  raw_text: z.string(), warnings: z.array(z.string()),
  confidence: z.object({ overall: confidenceSchema, course_name: confidenceSchema, class_time: confidenceSchema, store_name: confidenceSchema, coach_name: confidenceSchema, attendees: confidenceSchema }),
});
export type VisionExtraction = z.infer<typeof visionExtractionSchema>;
export type VisionConfirmationDraft = VisionExtraction;
export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;
export type VisionProviderName = "mock" | "openai";
