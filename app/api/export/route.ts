import { NextRequest } from "next/server";
import { statsService } from "@/services/stats.service";

function csvCell(value: string | number) { return `"${String(value).replaceAll('"', '""')}"`; }

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  const { rows } = await statsService.getStats({ month: search.get("month"), quarter: search.get("quarter"), username: search.get("username") });
  const csv = ["用户名,上课次数,最近上课时间", ...rows.map((row) => [csvCell(row.username), row.class_count, csvCell(row.last_class_time)].join(","))].join("\n");
  return new Response(`\uFEFF${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="class-stats-${Date.now()}.csv"` } });
}
