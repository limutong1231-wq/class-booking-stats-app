import { NextResponse } from "next/server";
import { ClassValidationError, classService, DuplicateImageError } from "@/services/class.service";

export async function POST(request: Request) {
  try { return NextResponse.json({ id: await classService.saveConfirmed(await request.json()) }, { status: 201 }); }
  catch (error) {
    if (error instanceof ClassValidationError) return NextResponse.json({ error: error.message, details: error.details }, { status: 400 });
    if (error instanceof DuplicateImageError) return NextResponse.json({ error: error.message }, { status: 409 });
    return NextResponse.json({ error: error instanceof Error ? error.message : "保存失败" }, { status: 500 });
  }
}
