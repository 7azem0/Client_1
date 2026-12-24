
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { validateLogin } from "@/lib/auth/validation";
import { verifyPassword } from "@/lib/auth/password";
import {
  createSession,
  setSessionCookie,
} from "@/lib/auth/session";
import {
  consumeRateLimit,
  resetRateLimit,
} from "@/lib/auth/rate-limit";

const INVALID_CREDENTIALS = "بيانات تسجيل الدخول غير صحيحة.";

function rateLimitResponse(retryAfterSeconds: number) {
  return NextResponse.json(
    {
      error: "محاولات تسجيل الدخول كثيرة. يرجى الانتظار قبل المحاولة مرة أخرى.",
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    },
  );
}

export async function POST(request: Request) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "بيانات الطلب غير صالحة." },
        { status: 400 },
      );
    }

    const validation = validateLogin(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "يرجى مراجعة بيانات تسجيل الدخول.",
          errors: validation.errors,
        },
        { status: 400 },
      );
    }

    const { identifier, password } = validation.data;

    // Keep the existing rate-limit key so existing customer
    // rate-limit records remain effective after this update.
    const rateLimit = await consumeRateLimit(
      "customer-login",
      identifier,
    );

    if (!rateLimit.allowed) {
      return rateLimitResponse(rateLimit.retryAfterSeconds);
    }

    const user = await prisma.user.findFirst({
      where: identifier.includes("@")
        ? { email: identifier }
        : { phone: identifier },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        passwordHash: true,
        role: true,
        isActive: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: INVALID_CREDENTIALS },
        { status: 401 },
      );
    }

    const passwordMatches = await verifyPassword(
      password,
      user.passwordHash,
    );

    // Authorization is based on the persisted database role.
    // The email address itself never grants administrator access.
    if (
      !passwordMatches ||
      !user.isActive ||
      (user.role !== "CUSTOMER" && user.role !== "ADMIN")
    ) {
      return NextResponse.json(
        { error: INVALID_CREDENTIALS },
        { status: 401 },
      );
    }

    await resetRateLimit("customer-login", identifier);

    const token = await createSession(user.id);
    await setSessionCookie(token);

    return NextResponse.json(
      {
        message: "تم تسجيل الدخول بنجاح.",
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Authentication login error:", error);

    return NextResponse.json(
      {
        error: "حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.",
      },
      { status: 500 },
    );
  }
}
