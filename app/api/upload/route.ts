import { NextResponse } from "next/server";
import { UploadDuplicateError, UploadRecognitionError, uploadService, UploadValidationError } from "@/services/upload.service";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const image = (await request.formData()).get("image");
    if (!(image instanceof File)) throw new UploadValidationError("请选择图片");
    return NextResponse.json(await uploadService.recognizeAndStore(image));
  } catch (error) {
    if (error instanceof UploadValidationError) return NextResponse.json({ error: error.message }, { status: 400 });
    if (error instanceof UploadDuplicateError) return NextResponse.json({ error: error.message, duplicate_id: error.duplicateId }, { status: 409 });
    if (error instanceof UploadRecognitionError) return NextResponse.json({ error: error.message, upload_id: error.uploadId }, { status: 502 });
    console.error("Upload failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "上传失败" }, { status: 500 });
  }
}
