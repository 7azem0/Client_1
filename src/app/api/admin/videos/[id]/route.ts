import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth/authorization";
import { getCurrentUser } from "@/lib/auth/current-user";

function validUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value);
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  const { id } = await context.params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "بيانات غير صالحة." }, { status: 400 }); }
  const data: { title?: string; url?: string; thumbnailUrl?: string | null; isActive?: boolean; sortOrder?: number } = {};
  if (typeof body.title === "string" && body.title.trim().length >= 2 && body.title.trim().length <= 120) data.title = body.title.trim();
  if (typeof body.url === "string") {
    const url = body.url.trim();
    if (!url || !validUrl(url)) return NextResponse.json({ ok: false, error: "رابط الفيديو غير صالح." }, { status: 400 });
    data.url = url;
  }
  if (typeof body.thumbnailUrl === "string") {
    const thumb = body.thumbnailUrl.trim();
    if (thumb && !validUrl(thumb)) return NextResponse.json({ ok: false, error: "رابط الصورة المصغّرة غير صالح." }, { status: 400 });
    data.thumbnailUrl = thumb || null;
  }
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (Number.isInteger(body.sortOrder)) data.sortOrder = Number(body.sortOrder);
  if (!Object.keys(data).length) return NextResponse.json({ ok: false, error: "لا توجد تعديلات صالحة." }, { status: 400 });
  const result = await prisma.homepageVideo.updateMany({ where: { id }, data });
  if (!result.count) return NextResponse.json({ ok: false, error: "الفيديو غير موجود." }, { status: 404 });
  const admin = await getCurrentUser();
  await prisma.auditLog.create({ data: { actorId: admin?.id ?? null, action: "VIDEO_UPDATED", entityType: "HomepageVideo", entityId: id } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  const { id } = await context.params;
  const result = await prisma.homepageVideo.deleteMany({ where: { id } });
  if (!result.count) return NextResponse.json({ ok: false, error: "الفيديو غير موجود." }, { status: 404 });
  const admin = await getCurrentUser();
  await prisma.auditLog.create({ data: { actorId: admin?.id ?? null, action: "VIDEO_DELETED", entityType: "HomepageVideo", entityId: id } });
  return NextResponse.json({ ok: true });
}
