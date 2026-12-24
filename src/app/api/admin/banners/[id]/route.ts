import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth/authorization";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  const { id } = await context.params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "بيانات غير صالحة." }, { status: 400 }); }
  const data: { title?: string; imageUrl?: string; linkUrl?: string | null; isActive?: boolean; sortOrder?: number } = {};
  if (typeof body.title === "string" && body.title.trim().length >= 2) data.title = body.title.trim();
  if (typeof body.imageUrl === "string") {
    const url = body.imageUrl.trim();
    if (url && !url.startsWith("/") && !/^https?:\/\//i.test(url)) return NextResponse.json({ ok: false, error: "رابط الصورة غير صالح." }, { status: 400 });
    data.imageUrl = url;
  }
  if (typeof body.linkUrl === "string") data.linkUrl = body.linkUrl.trim() || null;
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (Number.isInteger(body.sortOrder)) data.sortOrder = Number(body.sortOrder);
  if (!Object.keys(data).length) return NextResponse.json({ ok: false, error: "لا توجد تعديلات صالحة." }, { status: 400 });
  const result = await prisma.banner.updateMany({ where: { id }, data });
  if (!result.count) return NextResponse.json({ ok: false, error: "البانر غير موجود." }, { status: 404 });
  const admin = await getCurrentUser();
  await prisma.auditLog.create({ data: { actorId: admin?.id ?? null, action: "BANNER_UPDATED", entityType: "Banner", entityId: id } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  const { id } = await context.params;
  const result = await prisma.banner.deleteMany({ where: { id } });
  if (!result.count) return NextResponse.json({ ok: false, error: "البانر غير موجود." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
