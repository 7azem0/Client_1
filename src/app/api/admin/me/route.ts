import { NextResponse } from "next/server";
import { validSession } from "@/lib/db";

/**
 * Returns auth state. Accepts:
 * - noor_admin cookie (primary)
 * - Authorization: Bearer <token> (fallback for environments where cookies are blocked)
 */
export async function GET(req: Request) {
  const cookieToken = req.headers
    .get("cookie")
    ?.match(/noor_admin=([^;]+)/)?.[1];
  const bearer =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? undefined;

  const ok =
    (await validSession(cookieToken)) || (await validSession(bearer));

  return NextResponse.json({ ok });
}
