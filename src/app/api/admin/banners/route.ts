import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth/authorization";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function POST(request: Request) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "بيانات غير صالحة." }, { status: 400 }); }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
  const linkUrl = typeof body.linkUrl === "string" ? body.linkUrl.trim() : "";
  if (title.length < 2 || title.length > 160 || !imageUrl || (!/^https?:\/\//i.test(imageUrl) && !imageUrl.startsWith("/")) ||
      (linkUrl && !linkUrl.startsWith("/") && !/^https?:\/\//i.test(linkUrl))) {
    return NextResponse.json({ ok: false, error: "تحقق من العنوان ورابط الصورة ورابط الانتقال." }, { status: 400 });
  }
  const admin = await getCurrentUser();
  const banner = await prisma.banner.create({ data: {
    title, imageUrl, linkUrl: linkUrl || null, isActive: body.isActive !== false,
    sortOrder: Number.isInteger(body.sortOrder) ? Number(body.sortOrder) : 0,
  } });
  await prisma.auditLog.create({ data: { actorId: admin?.id ?? null, action: "BANNER_CREATED", entityType: "Banner", entityId: banner.id } });
  return NextResponse.json({ ok: true, banner }, { status: 201 });
}
