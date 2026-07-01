import { createHash } from "node:crypto";
import { classService } from "@/services/class.service";
import { visionService } from "@/services/vision.service";
import { uploadRepository } from "@/repositories/upload.repository";
import type { UploadRecognitionResult } from "@/types";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export class UploadValidationError extends Error { name = "UploadValidationError"; }
export class UploadDuplicateError extends Error { name = "UploadDuplicateError"; constructor(message: string, public duplicateId: string) { super(message); } }

export const uploadService = {
  async recognizeAndStore(image: File): Promise<UploadRecognitionResult> {
    if (!ALLOWED_TYPES.has(image.type)) throw new UploadValidationError("仅支持 JPEG、PNG 或 WebP 图片");
    if (image.size === 0 || image.size > 10 * 1024 * 1024) throw new UploadValidationError("图片必须大于 0 且不超过 10MB");
    const bytes = Buffer.from(await image.arrayBuffer());
    const imageHash = createHash("sha256").update(bytes).digest("hex");
    const duplicateId = await classService.findDuplicate(imageHash);
    if (duplicateId) throw new UploadDuplicateError("这张截图已经保存过了", duplicateId);
    const extracted = await visionService.extract({ dataUrl: `data:${image.type};base64,${bytes.toString("base64")}` });
    const extension = image.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${new Date().toISOString().slice(0, 7)}/${imageHash}.${extension}`;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "class-screenshots";
    const imageUrl = await uploadRepository.storeImage({ bucket, path, bytes, contentType: image.type });
    return { image_url: imageUrl, image_hash: imageHash, provider: visionService.providerName(), extracted };
  },
};
