import { createClient } from "@supabase/supabase-js";

const requiredEnvironment = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
];

const missing = requiredEnvironment.filter((name) => {
  const value = process.env[name]?.trim();
  return !value || value.startsWith("YOUR_") || value.includes("YOUR_PROJECT");
});

if (missing.length > 0) {
  fail(
    `缺少 Supabase 配置：${missing.join(", ")}\n` +
      "请复制 .env.local.example 为 .env.local，填写真实值后重试。",
  );
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "class-screenshots";

try {
  new URL(url);
} catch {
  fail("NEXT_PUBLIC_SUPABASE_URL 不是有效 URL。");
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const requiredTables = [
  "workspaces",
  "brands",
  "stores",
  "coaches",
  "members",
  "member_aliases",
  "course_types",
  "imports",
  "source_files",
  "ai_extraction_runs",
  "classes",
  "class_coaches",
  "class_attendees",
  "screenshot_uploads",
];

console.log("正在检查 Supabase 连接…");

for (const table of requiredTables) {
  // A normal representation request is intentional: PostgREST can mask a missing
  // relation on some HEAD/count combinations, producing a false-positive startup check.
  const { error } = await supabase.from(table).select("id").limit(1);
  if (error) {
    if (isConnectionError(error)) {
      fail(
        `无法连接 Supabase 项目 ${new URL(url).hostname}：${error.message}\n` +
          "请确认 NEXT_PUBLIC_SUPABASE_URL 对应的项目仍然存在且未暂停，并检查本机 DNS/网络后重试。",
      );
    }

    fail(
      `数据库连接成功，但表 public.${table} 不可用：${error.message}\n` +
        "请先在 Supabase SQL Editor 按文件名顺序执行 supabase/migrations 中的全部 SQL。",
    );
  }
}

const { data: bucketData, error: bucketError } = await supabase.storage.getBucket(bucket);
if (bucketError || !bucketData) {
  fail(
    `数据库连接成功，但 Storage Bucket “${bucket}” 不可用：${bucketError?.message ?? "未找到"}\n` +
      "请重新执行 Sprint 1 migration，并确认 SUPABASE_STORAGE_BUCKET 名称一致。",
  );
}

console.log(`✓ Supabase 连接成功：${new URL(url).hostname}`);
console.log(`✓ ${requiredTables.length} 张数据表可访问`);
console.log(`✓ Storage Bucket 可访问：${bucket}`);

function fail(message) {
  console.error(`\nSupabase 启动检查失败\n${message}\n`);
  process.exit(1);
}

function isConnectionError(error) {
  const message = error instanceof Error ? error.message : String(error?.message ?? error);
  return /fetch failed|failed to fetch|network|enotfound|econnrefused|econnreset|timeout/i.test(
    message,
  );
}
