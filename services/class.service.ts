import { z } from "zod";
import { classRepository, DuplicateImageError } from "@/repositories/class.repository";
import { visionExtractionSchema } from "@/types/vision";
import type { AttendanceRecordUpdate, CreateClassInput } from "@/types";
import { assertNoDuplicateMemberNames } from "@/lib/member-identity";

const legacyPayloadSchema = z.object({
  course_name: z.string().trim().min(1), class_time: z.string().datetime({ offset: true }), store_name: z.string().trim(), coach_name: z.string().trim(),
  source_image_url: z.string().url(), image_hash: z.string().length(64), raw_ocr_text: z.string().default(""),
  attendees: z.array(z.object({ username: z.string().trim().min(1), checked_in: z.boolean() })).min(1),
});
const confirmedVisionPayloadSchema = z.object({ source_image_url: z.string().url(), image_hash: z.string().length(64), vision: visionExtractionSchema });
const attendancePayloadSchema = z.object({
  attendees: z.array(z.object({ attendee_id: z.string().uuid(), checked_in: z.boolean() })),
});

export class ClassValidationError extends Error { name = "ClassValidationError"; constructor(message: string, public details?: unknown) { super(message); } }
export class ClassNotFoundError extends Error { name = "ClassNotFoundError"; }
export { DuplicateImageError };

export const classService = {
  isConfigured: classRepository.isConfigured,
  healthCheck: () => classRepository.healthCheck(),
  list: () => classRepository.list(),
  getById: (id: string) => classRepository.getById(id),
  delete: (id: string) => classRepository.delete(id),
  findDuplicate: (imageHash: string) => classRepository.findIdByImageHash(imageHash),
  async updateAttendance(classId: string, body: unknown) {
    const parsed = attendancePayloadSchema.safeParse(body);
    if (!parsed.success) throw new ClassValidationError("签到数据格式不正确", parsed.error.flatten());
    const detail = await classRepository.getById(classId);
    if (!detail) throw new ClassNotFoundError("课程不存在");
    if (parsed.data.attendees.length !== detail.class_attendees.length) throw new ClassValidationError("签到名单与当前课程不一致，请刷新后重试");

    const updates = new Map(parsed.data.attendees.map((item) => [item.attendee_id, item.checked_in]));
    if (updates.size !== parsed.data.attendees.length) throw new ClassValidationError("签到名单包含重复会员");

    const records: AttendanceRecordUpdate[] = detail.class_attendees.map((attendee) => {
      const checkedIn = updates.get(attendee.id);
      if (checkedIn === undefined) throw new ClassValidationError("签到名单包含不属于当前课程的会员，请刷新后重试");
      return { ...attendee, class_id: detail.id, checked_in: checkedIn };
    });
    await classRepository.updateAttendance(records);
    return classRepository.getById(classId);
  },
  async saveConfirmed(body: unknown) {
    const visionPayload = confirmedVisionPayloadSchema.safeParse(body);
    const normalized: unknown = visionPayload.success ? {
      course_name: visionPayload.data.vision.course_name, class_time: visionPayload.data.vision.class_datetime,
      store_name: visionPayload.data.vision.studio_name, coach_name: visionPayload.data.vision.instructor_name,
      source_image_url: visionPayload.data.source_image_url, image_hash: visionPayload.data.image_hash,
      raw_ocr_text: JSON.stringify(visionPayload.data.vision),
      attendees: visionPayload.data.vision.members.map((member) => ({ username: member.name, checked_in: member.status === "checked_in" })),
    } : body;
    const parsed = legacyPayloadSchema.safeParse(normalized);
    if (!parsed.success) throw new ClassValidationError("请检查课程和用户信息", parsed.error.flatten());
    try { assertNoDuplicateMemberNames(parsed.data.attendees.map((item) => item.username)); }
    catch (error) { throw new ClassValidationError(error instanceof Error ? error.message : "签到名单包含重复会员"); }
    const input: CreateClassInput = parsed.data;
    return classRepository.create(input);
  },
};
