import { NextResponse } from "next/server";
import { classService } from "@/services/class.service";

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try { await classService.delete(id); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "删除失败" }, { status: 500 }); }
  return new NextResponse(null, { status: 204 });
}
