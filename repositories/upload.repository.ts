import { createAdminClient } from "@/repositories/supabase/client";
import type { UploadRepository } from "@/repositories/contracts";
import type { ScreenshotUpload, ScreenshotUploadStatus } from "@/types";

export const uploadRepository = {
  async storeImage(input: { bucket: string; path: string; bytes: Buffer; contentType: string }) {
    const storage = createAdminClient().storage.from(input.bucket);
    const { error } = await storage.upload(input.path, input.bytes, { contentType: input.contentType, upsert: true });
    if (error) throw error;
    return storage.getPublicUrl(input.path).data.publicUrl;
  },
  async deleteImage(bucket: string, path: string) {
    const { error } = await createAdminClient().storage.from(bucket).remove([path]);
    if (error) throw error;
  },
  async createRecord(input: { image_url: string; uploaded_at: string; upload_status: ScreenshotUploadStatus }) {
    const { data, error } = await createAdminClient().from("screenshot_uploads").insert(input).select("id, image_url, uploaded_at, upload_status").single();
    if (error) throw error;
    return data as ScreenshotUpload;
  },
  async updateRecordStatus(id: string, status: ScreenshotUploadStatus) {
    const { error } = await createAdminClient().from("screenshot_uploads").update({ upload_status: status }).eq("id", id);
    if (error) throw error;
  },
  async getRecordById(id: string) {
    const { data, error } = await createAdminClient().from("screenshot_uploads").select("id, image_url, uploaded_at, upload_status").eq("id", id).maybeSingle();
    if (error) throw error;
    return data as ScreenshotUpload | null;
  },
} satisfies UploadRepository;
