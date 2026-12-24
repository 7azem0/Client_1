import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { validateLogin } from "@/lib/auth/validation";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { consumeRateLimit, resetRateLimit } from "@/lib/auth/rate-limit";

const INVALID = "بيانات المدير غير صحيحة.";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: "بيانات الطلب غير صالحة." }, { status: 400 });
    }

    const validation = validateLogin(body);
    if (!validation.success) {
      return NextResponse.json({ ok: false, error: "أدخل البريد الإلكتروني أو الهاتف وكلمة المرور بشكل صحيح." }, { status: 400 });
    }

    const { identifier, password } = validation.data;
    const limit = await consumeRateLimit("admin-login", identifier);
    if (!limit.allowed) {
      return NextResponse.json(
        { ok: false, error: "محاولات تسجيل الدخول كثيرة. حاول مرة أخرى لاحقًا." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        ...(identifier.includes("@") ? { email: identifier } : { phone: identifier }),
        role: "ADMIN",
        isActive: true,
      },
      select: { id: true, fullName: true, email: true, phone: true, passwordHash: true, role: true },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ ok: false, error: INVALID }, { status: 401 });
    }

    await resetRateLimit("admin-login", identifier);
    const token = await createSession(user.id);
    await setSessionCookie(token);

    return NextResponse.json({
      ok: true,
      user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Admin login failed:", error);
    return NextResponse.json({ ok: false, error: "تعذّر تسجيل الدخول حاليًا." }, { status: 500 });
  }
}
