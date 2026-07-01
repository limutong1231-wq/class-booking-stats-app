import { NextResponse } from "next/server";
import OpenAI from "openai";
import { randomUUID } from "node:crypto";
import {
  visionService,
  VisionConfigurationError,
  VisionOutputError,
} from "@/services/vision.service";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  const debugId = randomUUID();
  const debugLog: Array<Record<string, unknown>> = [];
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      return errorResponse(415, "INVALID_CONTENT_TYPE", "请使用 multipart/form-data 上传图片", debugId, debugLog);
    }

    const form = await request.formData();
    const image = form.get("image");
    if (!(image instanceof File)) {
      return errorResponse(400, "IMAGE_MISSING", "缺少 image 图片文件", debugId, debugLog);
    }
    if (!ALLOWED_IMAGE_TYPES.has(image.type)) {
      return errorResponse(400, "IMAGE_TYPE_UNSUPPORTED", "仅支持 JPEG、PNG 或 WebP 图片", debugId, debugLog);
    }
    if (image.size === 0 || image.size > MAX_IMAGE_BYTES) {
      return errorResponse(400, "IMAGE_SIZE_INVALID", "图片必须大于 0 且不超过 10MB", debugId, debugLog);
    }

    debugLog.push({ event: "image_validated", type: image.type, size_bytes: image.size });

    const base64 = Buffer.from(await image.arrayBuffer()).toString("base64");
    const result = await visionService.extract(
      { imageUrl: `data:${image.type};base64,${base64}` },
      {
        onAttempt: (event) => {
          debugLog.push({ event: "openai_attempt", ...event });
          console.info("Vision attempt", { debug_id: debugId, ...event });
        },
      },
    );

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store", "X-Debug-Id": debugId, "X-Vision-Provider": visionService.providerName() },
    });
  } catch (error) {
    const details = describeError(error);
    console.error("Vision extraction failed", { debug_id: debugId, details, debug_log: debugLog, error });
    if (error instanceof VisionConfigurationError) {
      return errorResponse(503, "VISION_NOT_CONFIGURED", error.message, debugId, debugLog, details);
    }
    if (error instanceof VisionOutputError) {
      return errorResponse(502, "VISION_OUTPUT_INVALID", "AI 识别结果不稳定，请重新上传或稍后重试", debugId, debugLog, details);
    }
    if (error instanceof OpenAI.APIError) {
      return errorResponse(502, "OPENAI_API_ERROR", "OpenAI Vision 服务暂时不可用", debugId, debugLog, details);
    }
    return errorResponse(500, "VISION_UNKNOWN_ERROR", "图片识别失败", debugId, debugLog, details);
  }
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  debugId: string,
  debugLog: Array<Record<string, unknown>>,
  details = message,
) {
  return NextResponse.json(
    { error: message, code, debug_id: debugId, details, debug_log: debugLog },
    { status, headers: { "Cache-Control": "no-store", "X-Debug-Id": debugId } },
  );
}

function describeError(error: unknown) {
  if (error instanceof OpenAI.APIError) {
    return [
      error.message,
      error.status ? `HTTP ${error.status}` : null,
      error.code ? `code=${error.code}` : null,
      error.requestID ? `request_id=${error.requestID}` : null,
    ].filter(Boolean).join("; ");
  }
  if (error instanceof Error) {
    const cause = error.cause instanceof Error ? `; cause=${error.cause.message}` : "";
    return `${error.name}: ${error.message}${cause}`;
  }
  return String(error);
}
