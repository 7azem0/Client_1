
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

import {
  validateRegistration,
} from "@/lib/auth/validation";

import {
  hashPassword,
} from "@/lib/auth/password";

import {
  createSession,
  setSessionCookie,
} from "@/lib/auth/session";

import {
  consumeRateLimit,
} from "@/lib/auth/rate-limit";

function rateLimitResponse(retryAfterSeconds: number) {
  return NextResponse.json(
    {
      error: "محاولات كثيرة. يرجى الانتظار قبل المحاولة مرة أخرى.",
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

    // 2. Validate and normalize registration data.
    const validation = validateRegistration(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "يرجى مراجعة البيانات المدخلة.",
          errors: validation.errors,
        },
        { status: 400 },
      );
    }

    const {
      fullName,
      email,
      phone,
      password,
    } = validation.data;

    // 3. Apply independent rate limits.
    const [emailLimit, phoneLimit] = await Promise.all([
      consumeRateLimit("customer-register-email", email),
      consumeRateLimit("customer-register-phone", phone),
    ]);

    if (!emailLimit.allowed || !phoneLimit.allowed) {
      return rateLimitResponse(
        Math.max(
          emailLimit.retryAfterSeconds,
          phoneLimit.retryAfterSeconds,
        ),
      );
    }

    // 4. Check for existing accounts.
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { phone },
        ],
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error: "البريد الإلكتروني أو رقم الهاتف مستخدم بالفعل.",
        },
        { status: 409 },
      );
    }

    // 5. Hash password.
    const passwordHash = await hashPassword(password);

    // 6. Create customer account.
    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        phone,
        passwordHash,
        role: "CUSTOMER",
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    // 7. Create session.
    let token: string;

    try {
      token = await createSession(user.id);
    } catch (error) {
      // Avoid leaving an account without a usable session
      // if session creation fails.
      await prisma.user.deleteMany({
        where: { id: user.id },
      });

      throw error;
    }

    // 8. Set secure session cookie.
    await setSessionCookie(token);

    // 9. Return safe customer data.
    return NextResponse.json(
      {
        message: "تم إنشاء الحساب بنجاح.",
        user,
      },
      { status: 201 },
    );
  } catch (error) {
    // Handle concurrent registration attempts that violate
    // the unique email or phone constraints.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          error: "البريد الإلكتروني أو رقم الهاتف مستخدم بالفعل.",
        },
        { status: 409 },
      );
    }

    console.error("Customer registration error:", error);

    return NextResponse.json(
      {
        error: "حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة مرة أخرى.",
      },
      { status: 500 },
    );
  }
}
