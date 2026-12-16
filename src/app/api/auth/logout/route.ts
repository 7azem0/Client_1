
import { NextResponse } from "next/server";

import {
  clearSessionCookie,
  getSessionToken,
  revokeSession,
} from "@/lib/auth/session";

export async function POST() {
  try {
    const token = await getSessionToken();

    if (token) {
      await revokeSession(token);
    }

    await clearSessionCookie();

    return NextResponse.json({
      message: "تم تسجيل الخروج بنجاح.",
    });
  } catch (error) {
    console.error("Customer logout error:", error);

    return NextResponse.json(
      {
        error: "تعذر تسجيل الخروج. يرجى المحاولة مرة أخرى.",
      },
      { status: 500 },
    );
  }
}
