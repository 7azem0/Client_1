import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createOrderAccessToken,
  normalizeEgyptianPhone,
  orderAccessCookieName,
  orderAccessCookieOptions,
} from "@/lib/order-access";

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function ip(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function blocked(key: string): boolean {
  const now = Date.now();
  if (attempts.size > 1000) {
    for (const [attemptKey, entry] of attempts) {
      if (entry.resetAt < now) attempts.delete(attemptKey);
    }
  }
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) return false;
  return entry.count >= MAX_ATTEMPTS;
}

function record(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await ctx.params;
  const key = `${ip(req)}:${orderNumber}`;
  if (blocked(key)) {
    return NextResponse.json({ ok: false, error: "حاول مرة أخرى بعد قليل" }, { status: 429 });
  }
  record(key);

  let body: { phone?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "بيانات غير صالحة" }, { status: 400 });
  }
  if (typeof body.phone !== "string") {
    return NextResponse.json({ ok: false, error: "رقم الهاتف مطلوب" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { userId: true, customerPhone: true },
  });
  if (!order || order.userId || !order.customerPhone) {
    return NextResponse.json({ ok: false, error: "تعذر استعادة الوصول" }, { status: 404 });
  }
  if (normalizeEgyptianPhone(body.phone) !== normalizeEgyptianPhone(order.customerPhone)) {
    // Use the same response as an unknown/registered order so this endpoint
    // does not become an order-existence or phone oracle.
    return NextResponse.json({ ok: false, error: "تعذر استعادة الوصول" }, { status: 404 });
  }

  const access = createOrderAccessToken();
  const updated = await prisma.order.updateMany({
    where: { orderNumber, userId: null },
    data: {
      accessTokenHash: access.hash,
      accessTokenExpiresAt: access.expiresAt,
    },
  });
  if (updated.count !== 1) {
    return NextResponse.json({ ok: false, error: "تعذر استعادة الوصول" }, { status: 409 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    orderAccessCookieName(orderNumber),
    access.token,
    orderAccessCookieOptions()
  );
  return response;
}
