import { createAdminClient } from "@/repositories/supabase/client";
import type { UploadRepository } from "@/repositories/contracts";

export const uploadRepository = {
  async storeImage(input: { bucket: string; path: string; bytes: Buffer; contentType: string }) {
    const storage = createAdminClient().storage.from(input.bucket);
    const { error } = await storage.upload(input.path, input.bytes, { contentType: input.contentType, upsert: true });
    if (error) throw error;
    return storage.getPublicUrl(input.path).data.publicUrl;
  },
} satisfies UploadRepository;
