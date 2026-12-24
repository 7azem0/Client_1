import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth/authorization";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  const { id } = await context.params;
  let body: { isActive?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "بيانات غير صالحة." }, { status: 400 }); }
  if (typeof body.isActive !== "boolean") return NextResponse.json({ ok: false, error: "قيمة الحالة غير صالحة." }, { status: 400 });
  const admin = await getCurrentUser();
  if (admin?.id === id) return NextResponse.json({ ok: false, error: "لا يمكن تعطيل حساب المدير المستخدم حاليًا." }, { status: 400 });
  const result = await prisma.user.updateMany({ where: { id, role: "CUSTOMER" }, data: { isActive: body.isActive } });
  if (!result.count) return NextResponse.json({ ok: false, error: "العميل غير موجود." }, { status: 404 });
  await prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  await prisma.auditLog.create({ data: { actorId: admin?.id ?? null, action: body.isActive ? "CUSTOMER_ENABLED" : "CUSTOMER_DISABLED", entityType: "User", entityId: id } });
  return NextResponse.json({ ok: true });
}
