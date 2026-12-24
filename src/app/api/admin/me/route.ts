import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function GET() {
  const user = await getCurrentUser();
  const ok = user?.role === "ADMIN" && user.isActive;
  return NextResponse.json({
    ok: Boolean(ok),
    user: ok ? { id: user.id, fullName: user.fullName, email: user.email } : null,
  });
}
