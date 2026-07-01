import { NextRequest, NextResponse } from "next/server";
import { statsService } from "@/services/stats.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const search = request.nextUrl.searchParams;
    const result = await statsService.getStats({ month: search.get("month"), quarter: search.get("quarter"), username: search.get("username") });
    return NextResponse.json({ data: result.rows, summary: result.summary }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "统计失败" }, { status: 500 });
  }
}
