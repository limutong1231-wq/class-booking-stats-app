import { uploadService } from "@/services/upload.service";

export const getScreenshotUpload = (id: string) => uploadService.getById(id);
