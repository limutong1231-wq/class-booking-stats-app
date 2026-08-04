import { createAdminClient, isSupabaseConfigured } from "@/repositories/supabase/client";
import type { AttendanceRecordUpdate, ClassDetail, ClassListItem, CreateClassInput } from "@/types";
import type { ClassRepository } from "@/repositories/contracts";

export class DuplicateImageError extends Error { name = "DuplicateImageError"; }

export const classRepository = {
  isConfigured: isSupabaseConfigured,
  async healthCheck() {
    if (!isSupabaseConfigured()) return false;
    const { error } = await createAdminClient().from("classes").select("id").limit(1);
    return !error;
  },
  async findIdByImageHash(imageHash: string) {
    const { data, error } = await createAdminClient().from("classes").select("id").eq("image_hash", imageHash).maybeSingle();
    if (error) throw error;
    return data?.id as string | undefined;
  },
  async list(): Promise<ClassListItem[]> {
    const { data, error } = await createAdminClient().from("classes").select("id, course_name, class_time, store_name, coach_name, class_attendees(count)").order("class_time", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((item) => ({ id: item.id, course_name: item.course_name, class_time: item.class_time, store_name: item.store_name, coach_name: item.coach_name, attendee_count: item.class_attendees[0]?.count ?? 0 }));
  },
  async getById(id: string): Promise<ClassDetail | null> {
    const { data, error } = await createAdminClient().from("classes").select("id, course_name, class_time, store_name, coach_name, class_attendees(id, member_id, username, checked_in)").eq("id", id).maybeSingle();
    if (error) throw error;
    return data as ClassDetail | null;
  },
  async create(input: CreateClassInput) {
    const supabase = createAdminClient();
    const { attendees, ...classInput } = input;
    const { data, error } = await supabase.from("classes").insert(classInput).select("id").single();
    if (error) { if (error.code === "23505") throw new DuplicateImageError("这张截图已经保存过了"); throw error; }
    const { error: attendeeError } = await supabase.from("class_attendees").insert(attendees.map((attendee) => ({ ...attendee, class_id: data.id })));
    if (attendeeError) { await supabase.from("classes").delete().eq("id", data.id); throw attendeeError; }
    return data.id as string;
  },
  async updateAttendance(records: AttendanceRecordUpdate[]) {
    if (!records.length) return;
    const { error } = await createAdminClient().from("class_attendees").upsert(records, { onConflict: "id" });
    if (error) throw error;
  },
  async delete(id: string) {
    const { error } = await createAdminClient().from("classes").delete().eq("id", id);
    if (error) throw error;
  },
} satisfies ClassRepository;
