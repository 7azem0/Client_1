import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth/authorization";
import { moderateReview } from "@/lib/db";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  const { id } = await context.params;
  let body: { status?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "بيانات غير صالحة." }, { status: 400 }); }
  if (body.status !== "APPROVED" && body.status !== "REJECTED") return NextResponse.json({ ok: false, error: "حالة التقييم غير صالحة." }, { status: 400 });
  const updated = await moderateReview(id, body.status);
  if (!updated) return NextResponse.json({ ok: false, error: "التقييم غير موجود." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
