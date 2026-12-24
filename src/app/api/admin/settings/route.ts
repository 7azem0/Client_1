import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/auth/authorization";
import { getCurrentUser } from "@/lib/auth/current-user";
import { DEFAULT_PAYMENT_METHODS, DEFAULT_SHIPPING } from "@/lib/store-settings";

export async function PUT(request: Request) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ ok: false, error: "غير مصرح." }, { status: 401 });
  let body: { shipping?: Record<string, unknown>; paymentMethods?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "بيانات غير صالحة." }, { status: 400 }); }

  const threshold = Number(body.shipping?.freeShippingThreshold);
  const flat = Number(body.shipping?.flatShipping);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 10000000 ||
      !Number.isFinite(flat) || flat < 0 || flat > 100000) {
    return NextResponse.json({ ok: false, error: "قيم الشحن غير صالحة." }, { status: 400 });
  }

  const methods = Array.isArray(body.paymentMethods) ? body.paymentMethods : null;
  if (!methods || methods.length === 0 || methods.length > 10 ||
      !methods.every((method) => typeof method === "object" && method !== null &&
        typeof (method as { id?: unknown }).id === "string" &&
        DEFAULT_PAYMENT_METHODS.some((allowed) => allowed.id === (method as { id: string }).id) &&
        typeof (method as { enabled?: unknown }).enabled === "boolean")) {
    return NextResponse.json({ ok: false, error: "قائمة طرق الدفع غير صالحة." }, { status: 400 });
  }
  if (!methods.some((method) => (method as { enabled: boolean }).enabled)) {
    return NextResponse.json({ ok: false, error: "يجب تفعيل طريقة دفع واحدة على الأقل." }, { status: 400 });
  }

  const admin = await getCurrentUser();
  const normalizedMethods = DEFAULT_PAYMENT_METHODS.map((allowed) => {
    const supplied = methods.find((method) => (method as { id: string }).id === allowed.id) as { enabled: boolean } | undefined;
    return { ...allowed, enabled: supplied?.enabled ?? false };
  });
  await prisma.$transaction([
    prisma.storeSetting.upsert({
      where: { key: "shipping" },
      create: { key: "shipping", value: { freeShippingThreshold: threshold, flatShipping: flat }, updatedById: admin?.id ?? null },
      update: { value: { freeShippingThreshold: threshold, flatShipping: flat }, updatedById: admin?.id ?? null },
    }),
    prisma.storeSetting.upsert({
      where: { key: "payments" },
      create: { key: "payments", value: { methods: normalizedMethods }, updatedById: admin?.id ?? null },
      update: { value: { methods: normalizedMethods }, updatedById: admin?.id ?? null },
    }),
    prisma.auditLog.create({
      data: { actorId: admin?.id ?? null, action: "STORE_CHECKOUT_SETTINGS_UPDATED", entityType: "StoreSetting", entityId: "shipping,payments" },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
