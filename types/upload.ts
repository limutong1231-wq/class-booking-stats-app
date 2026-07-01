import type { VisionConfirmationDraft, VisionProviderName } from "@/types/vision";

export type UploadRecognitionResult = { image_url: string; image_hash: string; provider: VisionProviderName; extracted: VisionConfirmationDraft };
export type PendingClassUpload = UploadRecognitionResult;
