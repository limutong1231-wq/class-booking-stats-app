import type { VisionConfirmationDraft, VisionProviderName } from "@/types/vision";

export type UploadRecognitionResult = { image_url: string; image_hash: string; provider: VisionProviderName; extracted: VisionConfirmationDraft };
export type ScreenshotUploadStatus = "uploaded" | "recognized" | "recognition_failed";
export type ScreenshotUpload = { id: string; image_url: string; uploaded_at: string; upload_status: ScreenshotUploadStatus };
export type UploadRecognitionResultWithRecord = UploadRecognitionResult & { upload_id: string };
export type PendingClassUpload = UploadRecognitionResultWithRecord;
