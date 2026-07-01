import { NextResponse } from "next/server";
import { ClassNotFoundError, ClassValidationError, classService } from "@/services/class.service";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "请求内容不是有效 JSON" }, { status: 400 }); }

  try {
    const classDetail = await classService.updateAttendance(id, body);
    return NextResponse.json({ class: classDetail });
  } catch (error) {
    if (error instanceof ClassValidationError) return NextResponse.json({ error: error.message, details: error.details }, { status: 400 });
    if (error instanceof ClassNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    return NextResponse.json({ error: error instanceof Error ? error.message : "保存签到失败" }, { status: 500 });
  }
}
