
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user || user.role !== "CUSTOMER") {
      return NextResponse.json(
        { error: "غير مصرح بالوصول." },
        { status: 401 },
      );
    }

    return NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Customer session lookup error:", error);

    return NextResponse.json(
      { error: "تعذر التحقق من جلسة المستخدم." },
      { status: 500 },
    );
  }
}
