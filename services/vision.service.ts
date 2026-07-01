import OpenAI from "openai";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ZodError } from "zod";
import { extractClassInfoFromImage } from "@/lib/vision";
import { visionExtractionSchema, type VisionExtraction, type VisionProviderName } from "@/types/vision";

export type VisionImageInput = { imageUrl: string };
export type VisionAttemptEvent = { attempt: number; max_attempts: number; state: "started" | "succeeded" | "failed"; retryable?: boolean; reason?: string };
export type VisionOptions = { model?: string; maxAttempts?: number; onAttempt?: (event: VisionAttemptEvent) => void };

export class VisionConfigurationError extends Error { name = "VisionConfigurationError"; }
export class VisionOutputError extends Error { name = "VisionOutputError"; }

function hasOpenAIKey() {
  const key = process.env.OPENAI_API_KEY?.trim();
  return Boolean(key && !key.startsWith("YOUR_"));
}

function providerName(): VisionProviderName {
  const configured = process.env.VISION_PROVIDER?.trim().toLowerCase() || "auto";
  if (configured === "mock" || configured === "openai") return configured;
  if (configured === "auto") return hasOpenAIKey() ? "openai" : "mock";
  throw new VisionConfigurationError(`不支持的 VISION_PROVIDER：${configured}`);
}

async function extract(image: VisionImageInput, options: VisionOptions = {}): Promise<VisionExtraction> {
  const provider = providerName();
  if (provider === "openai" && !hasOpenAIKey()) throw new VisionConfigurationError("尚未配置有效的 OPENAI_API_KEY");
  return withRetry(async () => {
    const raw = provider === "mock"
      ? await readMockFixture()
      : await extractClassInfoFromImage(image.imageUrl, { model: options.model });
    try { return normalize(visionExtractionSchema.parse(raw)); }
    catch (error) { if (error instanceof ZodError) throw new VisionOutputError(`${provider} Provider 返回结果未通过严格 JSON 校验`, { cause: error }); throw error; }
  }, options.maxAttempts ?? 3, options.onAttempt);
}

export const visionService = { extract, providerName };

async function readMockFixture(): Promise<unknown> {
  const root = process.cwd();
  const configuredPath = process.env.VISION_MOCK_FIXTURE?.trim() || "fixtures/vision/mock-class.json";
  const fixturePath = path.resolve(root, configuredPath);
  if (fixturePath !== root && !fixturePath.startsWith(`${root}${path.sep}`)) throw new VisionConfigurationError("VISION_MOCK_FIXTURE 必须位于项目目录内");
  try { return JSON.parse(await readFile(fixturePath, "utf8")); }
  catch (error) { throw new VisionOutputError(`无法读取 Mock Vision JSON：${configuredPath}`, { cause: error }); }
}

function normalize(input: VisionExtraction): VisionExtraction {
  const members: VisionExtraction["members"] = [];
  const seen = new Set<string>();
  for (const member of input.members) {
    const name = member.name.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    members.push({ name, status: member.status });
  }
  let classDatetime = input.class_datetime.trim();
  const rfc3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
  if (classDatetime && (!rfc3339.test(classDatetime) || Number.isNaN(Date.parse(classDatetime)))) classDatetime = "";
  return visionExtractionSchema.parse({
    course_name: input.course_name.trim(),
    class_datetime: classDatetime,
    studio_name: input.studio_name.trim(),
    instructor_name: input.instructor_name.trim(),
    members,
  });
}

async function withRetry<T>(operation: () => Promise<T>, maxAttempts: number, onAttempt?: (event: VisionAttemptEvent) => void): Promise<T> {
  const attempts = Math.max(1, Math.min(maxAttempts, 5)); let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    onAttempt?.({ attempt, max_attempts: attempts, state: "started" });
    try { const result = await operation(); onAttempt?.({ attempt, max_attempts: attempts, state: "succeeded" }); return result; }
    catch (error) {
      lastError = error; const retryable = isRetryable(error);
      onAttempt?.({ attempt, max_attempts: attempts, state: "failed", retryable, reason: error instanceof Error ? error.message : String(error) });
      if (attempt === attempts || !retryable) throw error;
      await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** (attempt - 1) + Math.floor(Math.random() * 200)));
    }
  }
  throw lastError;
}

function isRetryable(error: unknown) {
  if (error instanceof VisionOutputError) return true;
  if (error instanceof OpenAI.APIError) return error.status === 408 || error.status === 409 || error.status === 429 || error.status >= 500;
  return error instanceof Error && ["APIConnectionError", "APIConnectionTimeoutError", "OPENAI_STRUCTURED_OUTPUT_EMPTY"].includes(error.name === "Error" ? error.message : error.name);
}
