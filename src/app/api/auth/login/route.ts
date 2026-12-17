
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

import {
  validateLogin,
} from "@/lib/auth/validation";

import {
  verifyPassword,
} from "@/lib/auth/password";

import {
  createSession,
  setSessionCookie,
} from "@/lib/auth/session";

import {
  consumeRateLimit,
  resetRateLimit,
} from "@/lib/auth/rate-limit";

const INVALID_CREDENTIALS =
  "بيانات تسجيل الدخول غير صحيحة.";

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
    // 1. Parse request body.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "بيانات الطلب غير صالحة." },
        { status: 400 },
      );
    }

    // 2. Validate and normalize credentials.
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

    // 3. Apply rate limiting to the normalized identifier.
    const rateLimit = await consumeRateLimit(
      "customer-login",
      identifier,
    );

    if (!rateLimit.allowed) {
      return rateLimitResponse(rateLimit.retryAfterSeconds);
    }

    // 4. Find the account by email or phone.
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

    // 5. Verify credentials.
    // Use the same generic response for unknown users,
    // incorrect passwords, inactive accounts, and other roles.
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

    if (
      !passwordMatches ||
      !user.isActive ||
      user.role !== "CUSTOMER"
    ) {
      return NextResponse.json(
        { error: INVALID_CREDENTIALS },
        { status: 401 },
      );
    }

    // 6. Clear failed-attempt history after successful verification.
    await resetRateLimit("customer-login", identifier);

    // 7. Create a new session.
    const token = await createSession(user.id);

    // 8. Set the HTTP-only session cookie.
    await setSessionCookie(token);

    // 9. Return safe customer information.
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
    console.error("Customer login error:", error);

    return NextResponse.json(
      {
        error: "حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.",
      },
      { status: 500 },
    );
  }
}
