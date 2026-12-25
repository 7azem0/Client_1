import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth/authorization";
import { getCurrentUser } from "@/lib/auth/current-user";

function validUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value);
}

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "بيانات غير صالحة." }, { status: 400 }); }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const url = typeof body.url === "string" ? body.url.trim() : "";
  const thumbnailUrl = typeof body.thumbnailUrl === "string" ? body.thumbnailUrl.trim() : "";
  if (title.length < 2 || title.length > 120 || !url || !validUrl(url) || (thumbnailUrl && !validUrl(thumbnailUrl))) {
    return NextResponse.json({ ok: false, error: "تحقق من العنوان ورابط الفيديو (يجب أن يبدأ بـ http:// أو https://)." }, { status: 400 });
  }
  const count = await prisma.homepageVideo.count();
  if (count >= 10) {
    return NextResponse.json({ ok: false, error: "الحد الأقصى 10 فيديوهات في الصفحة الرئيسية." }, { status: 400 });
  }
  const admin = await getCurrentUser();
  const video = await prisma.homepageVideo.create({ data: {
    title, url, thumbnailUrl: thumbnailUrl || null,
    isActive: body.isActive !== false,
    sortOrder: Number.isInteger(body.sortOrder) ? Number(body.sortOrder) : count,
  } });
  await prisma.auditLog.create({ data: { actorId: admin?.id ?? null, action: "VIDEO_CREATED", entityType: "HomepageVideo", entityId: video.id } });
  return NextResponse.json({ ok: true, video }, { status: 201 });
}
