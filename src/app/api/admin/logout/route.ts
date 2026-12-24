import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionToken, revokeSession } from "@/lib/auth/session";

export async function POST() {
  const token = await getSessionToken();
  await revokeSession(token);
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
