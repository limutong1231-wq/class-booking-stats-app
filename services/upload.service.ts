import { createHash, randomUUID } from "node:crypto";
import { classService } from "@/services/class.service";
import { visionService } from "@/services/vision.service";
import { uploadRepository } from "@/repositories/upload.repository";
import type { UploadRecognitionResultWithRecord } from "@/types";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export class UploadValidationError extends Error { name = "UploadValidationError"; }
export class UploadDuplicateError extends Error { name = "UploadDuplicateError"; constructor(message: string, public duplicateId: string) { super(message); } }
export class UploadRecognitionError extends Error { name = "UploadRecognitionError"; constructor(message: string, public uploadId: string) { super(message); } }

export const uploadService = {
  getById: (id: string) => uploadRepository.getRecordById(id),
  async recognizeAndStore(image: File): Promise<UploadRecognitionResultWithRecord> {
    if (!ALLOWED_TYPES.has(image.type)) throw new UploadValidationError("仅支持 JPEG、PNG 或 WebP 图片");
    if (image.size === 0 || image.size > 10 * 1024 * 1024) throw new UploadValidationError("图片必须大于 0 且不超过 10MB");
    const bytes = Buffer.from(await image.arrayBuffer());
    const imageHash = createHash("sha256").update(bytes).digest("hex");
    const duplicateId = await classService.findDuplicate(imageHash);
    if (duplicateId) throw new UploadDuplicateError("这张截图已经保存过了", duplicateId);
    const extension = image.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}-${imageHash}.${extension}`;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "class-screenshots";
    const imageUrl = await uploadRepository.storeImage({ bucket, path, bytes, contentType: image.type });
    let upload;
    try {
      upload = await uploadRepository.createRecord({ image_url: imageUrl, uploaded_at: new Date().toISOString(), upload_status: "uploaded" });
    } catch (error) {
      await uploadRepository.deleteImage(bucket, path).catch((cleanupError) => console.error("Upload rollback failed", cleanupError));
      throw error;
    }
    let extracted;
    try {
      extracted = await visionService.extract({ imageUrl });
    } catch (error) {
      console.error("Vision recognition failed after upload", { upload_id: upload.id, error });
      await uploadRepository.updateRecordStatus(upload.id, "recognition_failed").catch((statusError) => console.error("Upload status update failed", statusError));
      throw new UploadRecognitionError("图片已上传，但 AI 识别暂时失败，请稍后重试", upload.id);
    }
    await uploadRepository.updateRecordStatus(upload.id, "recognized");
    return { upload_id: upload.id, image_url: imageUrl, image_hash: imageHash, provider: visionService.providerName(), extracted };
  },
};
